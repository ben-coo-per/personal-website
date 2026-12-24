// Creature bodies from WILD as voxels, drawn on a 2D canvas, and a cellular automaton that
// regrows one. The bodies in bodies.json are the game's own (its mixlab/rules/cells files,
// packed): a cell is x, y, z, a palette colour and, for a mixed kind, which parent owns it
// and whether it is skin, flesh or bone.
// x runs along the body, y is up, z is across with the midline at mid.

export interface RawBody {
	id: string;
	name: string;
	dims: number[];
	mid: number;
	palette: number[][];
	/** every cell of the body, where cells holds only the skin */
	n: number;
	stride: number;
	cells: string;
	traits: Record<string, number | boolean>;
	counts?: Record<string, number[]>;
}

export interface RawMix {
	a: RawBody;
	b: RawBody;
	child: RawBody;
}

export const OWNER = 1;
export const LIMB = 2;
/** a cell's tissue is flags >> TISSUE: 1 skin, 2 flesh, 3 bone */
export const TISSUE = 2;
const SKIN = 1;
const BONE = 3;
// the inside of an animal, as the game paints it (mixlab/skeleton/kingdom.py)
const FLESH_RGB = [219, 92, 107];
const BONE_RGB = [236, 226, 198];

export interface Body {
	name: string;
	dims: number[];
	mid: number;
	count: number;
	x: Uint8Array;
	y: Uint8Array;
	z: Uint8Array;
	colour: Uint8Array;
	/** OWNER (0 the first parent, 1 the second), LIMB, and the tissue from TISSUE up */
	flags: Uint8Array;
	palette: number[][];
	/** the grid, one wider on every side: the step a place is filled at, Infinity where it never is */
	born: Float32Array;
	gy: number;
	gz: number;
	/** the cells in the four orders they are painted in, by the quarter the camera is in */
	orders: Uint32Array[];
	/** the last step of its growth (0: fully grown from the start) */
	steps: number;
}

export function decode(raw: RawBody): Body {
	const bytes = Uint8Array.from(atob(raw.cells), (c) => c.charCodeAt(0));
	const s = raw.stride;
	const count = bytes.length / s;
	const x = new Uint8Array(count);
	const y = new Uint8Array(count);
	const z = new Uint8Array(count);
	const colour = new Uint8Array(count);
	const flags = new Uint8Array(count);
	for (let i = 0; i < count; i++) {
		x[i] = bytes[i * s];
		y[i] = bytes[i * s + 1];
		z[i] = bytes[i * s + 2];
		colour[i] = bytes[i * s + 3];
		flags[i] = s > 4 ? bytes[i * s + 4] : SKIN << TISSUE;
	}
	const [dx, dy, dz] = raw.dims;
	const gx = dx + 2;
	const gy = dy + 2;
	const gz = dz + 2;
	const at = (i: number) => ((x[i] + 1) * gy + (y[i] + 1)) * gz + (z[i] + 1);

	// What is outside the body: flooded in from a corner. Everything else is body, so a
	// body given as its skin alone still hides the faces that look inwards.
	const outside = new Uint8Array(gx * gy * gz);
	const filled = new Uint8Array(gx * gy * gz);
	for (let i = 0; i < count; i++) filled[at(i)] = 1;
	const queue = new Int32Array(gx * gy * gz);
	let head = 0;
	let tail = 0;
	queue[tail++] = 0;
	outside[0] = 1;
	const steps = [gy * gz, -gy * gz, gz, -gz, 1, -1];
	while (head < tail) {
		const p = queue[head++];
		const pz = p % gz;
		const py = ((p - pz) / gz) % gy;
		const px = (p - pz - py * gz) / (gy * gz);
		for (let k = 0; k < 6; k++) {
			if (k === 0 && px === gx - 1) continue;
			if (k === 1 && px === 0) continue;
			if (k === 2 && py === gy - 1) continue;
			if (k === 3 && py === 0) continue;
			if (k === 4 && pz === gz - 1) continue;
			if (k === 5 && pz === 0) continue;
			const q = p + steps[k];
			if (outside[q] || filled[q]) continue;
			outside[q] = 1;
			queue[tail++] = q;
		}
	}
	const born = new Float32Array(gx * gy * gz);
	for (let p = 0; p < born.length; p++) born[p] = outside[p] ? Infinity : 0;

	const index = Array.from({ length: count }, (_, i) => i);
	const orders = [0, 1, 2, 3].map((quarter) => {
		const sx = quarter & 1 ? -1 : 1;
		const sz = quarter & 2 ? -1 : 1;
		return Uint32Array.from(
			[...index].sort((a, b) => sx * (x[a] - x[b]) || sz * (z[a] - z[b]) || y[a] - y[b])
		);
	});
	return { name: raw.name, dims: raw.dims, mid: raw.mid, count, x, y, z, colour, flags, palette: raw.palette, born, gy, gz, orders, steps: 0 };
}

/**
 * Grow the body again in the order the game grows an animal (birth_order in its
 * mixlab/skeleton/skel_export.py): out from the middle of the trunk a cell at a time, the
 * bone first, the flesh around it eight steps behind, and the skin eight behind that. Sets
 * the step each cell is born at, and returns how many are alive after each step, by owner.
 */
export function grow(body: Body): { a: Uint16Array; b: Uint16Array } {
	const { count, x, y, z, flags, born, gy, gz } = body;
	const at = (i: number) => ((x[i] + 1) * gy + (y[i] + 1)) * gz + (z[i] + 1);
	// the trunk cell nearest the trunk's middle
	let cx = 0;
	let cy = 0;
	let cz = 0;
	let trunk = 0;
	for (let i = 0; i < count; i++) {
		if (flags[i] & LIMB) continue;
		cx += x[i];
		cy += y[i];
		cz += z[i];
		trunk++;
	}
	let seed = 0;
	let best = Infinity;
	for (let i = 0; i < count; i++) {
		if (trunk && flags[i] & LIMB) continue;
		const d = (x[i] - cx / trunk) ** 2 + (y[i] - cy / trunk) ** 2 + (z[i] - cz / trunk) ** 2;
		if (d < best) {
			best = d;
			seed = i;
		}
	}
	// how many cells away from it each cell is, going through the body face to face
	const cell = new Int32Array(born.length).fill(-1);
	for (let i = 0; i < count; i++) cell[at(i)] = i;
	const far = new Int32Array(count).fill(-1);
	const queue = new Int32Array(count);
	let head = 0;
	let tail = 0;
	far[seed] = 0;
	queue[tail++] = seed;
	let reach = 0;
	const faces = [gy * gz, -gy * gz, gz, -gz, 1, -1];
	while (head < tail) {
		const i = queue[head++];
		const p = at(i);
		for (const f of faces) {
			const j = cell[p + f];
			if (j < 0 || far[j] >= 0) continue;
			far[j] = far[i] + 1;
			reach = far[j];
			queue[tail++] = j;
		}
	}
	let last = 0;
	const step = new Int32Array(count);
	for (let i = 0; i < count; i++) {
		const tissue = flags[i] >> TISSUE;
		step[i] = (far[i] < 0 ? reach : far[i]) + (tissue === BONE ? 0 : tissue === SKIN ? 16 : 8);
		last = Math.max(last, step[i]);
	}
	const a = new Uint16Array(last + 1);
	const b = new Uint16Array(last + 1);
	for (let i = 0; i < count; i++) {
		born[at(i)] = step[i];
		(flags[i] & OWNER ? b : a)[step[i]]++;
	}
	for (let t = 1; t <= last; t++) {
		a[t] += a[t - 1];
		b[t] += b[t - 1];
	}
	body.steps = last;
	return { a, b };
}

/** Fully grown again. */
export function finish(body: Body) {
	const { count, x, y, z, born, gy, gz } = body;
	for (let i = 0; i < count; i++) born[((x[i] + 1) * gy + (y[i] + 1)) * gz + (z[i] + 1)] = 0;
	body.steps = 0;
}

/**
 * A strip of the body's skin as a picture (a data URL), for filling a bar with: the widest
 * unbroken patch of its surface, seen from the side it is broadest on, one pixel a cell.
 */
export function swatch(body: Body): string {
	const { count, x, y, z, colour, palette, dims } = body;
	// look along the axis the body is thinnest on (never along its length)
	const down = dims[1] < dims[2];
	const w = dims[0];
	const h = down ? dims[2] : dims[1];
	const top = new Int16Array(w * h).fill(-1);
	const tone = new Uint8Array(w * h);
	for (let i = 0; i < count; i++) {
		const v = down ? z[i] : dims[1] - 1 - y[i];
		const depth = down ? y[i] : z[i];
		const p = v * w + x[i];
		if (depth > top[p]) {
			top[p] = depth;
			tone[p] = colour[i];
		}
	}
	for (const [tw, th] of [[16, 6], [12, 5], [10, 4], [8, 4], [6, 3], [4, 2], [2, 1], [1, 1]]) {
		let best = -1;
		let bestAt = 0;
		for (let v0 = 0; v0 + th <= h; v0++)
			for (let u0 = 0; u0 + tw <= w; u0++) {
				const seen = new Set<number>();
				let full = true;
				for (let v = v0; v < v0 + th && full; v++)
					for (let u = u0; u < u0 + tw; u++) {
						if (top[v * w + u] < 0) {
							full = false;
							break;
						}
						seen.add(tone[v * w + u]);
					}
				// the patch with the most of its colours in it
				if (full && seen.size > best) {
					best = seen.size;
					bestAt = v0 * w + u0;
				}
			}
		if (best < 0) continue;
		const canvas = document.createElement('canvas');
		canvas.width = tw;
		canvas.height = th;
		const ctx = canvas.getContext('2d')!;
		for (let v = 0; v < th; v++)
			for (let u = 0; u < tw; u++) {
				const [r, g, b] = palette[tone[bestAt + v * w + u]];
				ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
				ctx.fillRect(u, v, 1, 1);
			}
		return canvas.toDataURL();
	}
	return '';
}

export interface Look {
	yaw: number;
	/** the growth step shown: cells born later are not there yet */
	step: number;
	/** paint the photo colours, or (null) the owners' */
	skin: boolean;
	/** the two owners' colours; a body with no owners takes the first */
	owners: [number[], number[]];
}

const PITCH = 0.42;

/** Paint the body, its middle at the canvas's middle, as large as fits at any yaw. */
export function draw(ctx: CanvasRenderingContext2D, body: Body, look: Look) {
	const { width, height } = ctx.canvas;
	ctx.clearRect(0, 0, width, height);
	const [dx, dy, dz] = body.dims;
	const { x, y, z, colour, flags, born, gy, gz, mid } = body;
	const sin = Math.sin(look.yaw);
	const cos = Math.cos(look.yaw);
	const sp = Math.sin(PITCH);
	const cp = Math.cos(PITCH);

	const across = Math.hypot(dx, Math.max(mid, dz - mid) * 2);
	const size = Math.min((width - 4) / across, (height - 4) / (dy * cp + across * sp));
	// where a step along each of the body's axes goes on the canvas
	const ex = [cos * size, -sin * sp * size];
	const ey = [0, -cp * size];
	const ez = [sin * size, cos * sp * size];
	const ox = width / 2 - (dx / 2) * ex[0] - (mid + 0.5) * ez[0];
	const oy = height / 2 - (dx / 2) * ex[1] - (dy / 2) * ey[1] - (mid + 0.5) * ez[1];

	// the two sides that face the camera, and the cells in an order that paints the far ones first
	const fx = sin < 0 ? 1 : -1;
	const fz = cos > 0 ? 1 : -1;
	const order = body.orders[(fx > 0 ? 0 : 1) | (fz > 0 ? 0 : 2)];
	const lit = (n: number) => 0.5 + 0.34 * Math.max(0, n);
	const shade = [1, lit(-fx * Math.sin(look.yaw - 0.7)), lit(fz * Math.cos(look.yaw - 0.7))];

	// with the skin on, what is under it shows as flesh and bone (while the body is still growing)
	const inside = body.palette.length;
	const tones = look.skin ? [...body.palette, FLESH_RGB, BONE_RGB] : look.owners;
	const css: string[] = [];
	for (let c = 0; c < tones.length; c++)
		for (let face = 0; face < 3; face++) {
			const [r, gr, b] = tones[c].map((v) => Math.round(v * shade[face]));
			css[c * 3 + face] = 'rgb(' + r + ',' + gr + ',' + b + ')';
		}

	// a finite step, so that what is outside the body (never born) is always later than it
	const now = Math.min(look.step, 1e9);
	const stepX = gy * gz;
	const hx = [ex[0] / 2, ex[1] / 2];
	const hy = [ey[0] / 2, ey[1] / 2];
	const hz = [ez[0] / 2, ez[1] / 2];
	const quad = (cx: number, cy: number, u: number[], v: number[], fill: string) => {
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.moveTo(cx - u[0] - v[0], cy - u[1] - v[1]);
		ctx.lineTo(cx + u[0] - v[0], cy + u[1] - v[1]);
		ctx.lineTo(cx + u[0] + v[0], cy + u[1] + v[1]);
		ctx.lineTo(cx - u[0] + v[0], cy - u[1] + v[1]);
		ctx.fill();
	};

	for (let n = 0; n < order.length; n++) {
		const i = order[n];
		const p = ((x[i] + 1) * gy + (y[i] + 1)) * gz + (z[i] + 1);
		if (born[p] > now) continue;
		const tissue = flags[i] >> TISSUE;
		const tone = (look.skin ? (tissue === SKIN ? colour[i] : inside + tissue - 2) : flags[i] & OWNER) * 3;
		const cx = ox + (x[i] + 0.5) * ex[0] + (z[i] + 0.5) * ez[0];
		const cy = oy + (x[i] + 0.5) * ex[1] + (y[i] + 0.5) * ey[1] + (z[i] + 0.5) * ez[1];
		if (born[p + gz] > now) quad(cx + hy[0], cy + hy[1], hx, hz, css[tone]);
		if (born[p + fx * stepX] > now) quad(cx + fx * hx[0], cy + fx * hx[1], hy, hz, css[tone + 1]);
		if (born[p + fz] > now) quad(cx + fz * hz[0], cy + fz * hz[1], hx, hy, css[tone + 2]);
	}
}
