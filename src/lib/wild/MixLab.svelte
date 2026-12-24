<script lang="ts">
	import { onMount } from 'svelte';
	import { decode, draw, finish, grow, swatch, type Body, type RawMix } from './voxel';

	// Two mixes made in the game, with their parents. The new body is grown again here in the
	// game's own order (bone, then flesh, then skin); the
	// traits beside it are the game's own, each with how much of it comes from either parent
	// (the share of the cells the game reads that trait from).

	const A = [216, 240, 184];
	const B = [243, 146, 55];
	const GROW_MS = 4200;

	interface Trait {
		key: string;
		label: string;
		share: (c: Record<string, number[]>) => number;
	}
	const part = (c: number[]) => c[0] / (c[0] + c[1]);
	const TRAITS: Trait[] = [
		{ key: 'speed', label: 'Speed', share: (c) => (part(c.limbs) + part(c.all)) / 2 },
		{ key: 'armour', label: 'Armor', share: (c) => part(c.skin) },
		{ key: 'strength', label: 'Attack', share: (c) => part(c.inside) }
	];

	let mixes: RawMix[] = $state([]);
	let at = $state(0);
	let skin = $state(true);
	let step = $state(0);
	let steps = $state(0);
	let alive = $state([0, 0]);
	let growing = $state(false);
	/** each mix's parents' skin, as pictures the bars are filled with */
	let skins: [string, string][] = $state([]);

	let canvasA: HTMLCanvasElement | undefined = $state();
	let canvasB: HTMLCanvasElement | undefined = $state();
	let canvasC: HTMLCanvasElement | undefined = $state();
	let root: HTMLElement | undefined = $state();

	const mix = $derived(mixes[at]);
	const pct = (v: number) => Math.round(v * 100);

	let bodies: { a: Body; b: Body; child: Body }[] = [];
	let tally: { a: Uint16Array; b: Uint16Array } | null = null;
	let yaw = -0.6;
	let spin = true;
	let grownAt = 0;
	let dirty = true;
	let still = false;

	function start(animate = true) {
		const body = bodies[at]?.child;
		if (!body) return;
		if (animate && !still) {
			tally = grow(body);
			steps = body.steps;
			step = 0;
			grownAt = performance.now();
			growing = true;
		} else {
			finish(body);
			tally = null;
			growing = false;
			alive = mixes[at].child.counts!.all;
		}
		dirty = true;
	}

	function pick(next: number) {
		at = (next + mixes.length) % mixes.length;
		start();
	}

	function paint(now: number) {
		const set = bodies[at];
		if (!set || !canvasA || !canvasB || !canvasC) return;
		if (growing && tally) {
			const t = Math.min(1, (now - grownAt) / GROW_MS);
			step = Math.round(t * steps);
			alive = [tally.a[step], tally.b[step]];
			if (t >= 1) {
				growing = false;
				finish(set.child);
			}
		}
		const base = { yaw, step: Infinity };
		draw(canvasA.getContext('2d')!, set.a, { ...base, skin, owners: [A, A] });
		draw(canvasB.getContext('2d')!, set.b, { ...base, skin, owners: [B, B] });
		draw(canvasC.getContext('2d')!, set.child, {
			...base,
			skin,
			owners: [A, B],
			step: growing ? step : Infinity
		});
	}

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let frame = 0;
		let last = 0;
		let seen = false;
		let started = false;
		let gone = false;

		import('./bodies.json').then((data) => {
			if (gone) return;
			const raw = (data.default as { mixes: RawMix[] }).mixes;
			bodies = raw.map((m) => ({ a: decode(m.a), b: decode(m.b), child: decode(m.child) }));
			skins = bodies.map((b) => [swatch(b.a), swatch(b.b)]);
			mixes = raw;
			alive = raw[0].child.counts!.all;
			// fully grown until it is first seen, so the picture is never empty
			paint(performance.now());
			if (seen) begin();
		});

		const begin = () => {
			if (started || !bodies.length) return;
			started = true;
			start();
		};
		const watch = new IntersectionObserver(
			([entry]) => {
				seen = entry.isIntersecting;
				if (seen) begin();
			},
			{ threshold: 0.4 }
		);
		if (root) watch.observe(root);

		// A slow turn, redrawn about fifteen times a second: the screen is an old LCD.
		const tick = (now: number) => {
			frame = requestAnimationFrame(tick);
			if (!seen || document.hidden || now - last < 66) return;
			const dt = Math.min(0.2, (now - last) / 1000);
			last = now;
			if (spin && !still) {
				yaw += dt * 0.32;
				dirty = true;
			}
			if (dirty || growing) {
				dirty = false;
				paint(now);
			}
		};
		frame = requestAnimationFrame(tick);
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			watch.disconnect();
		};
	});

	// what the picture shows, whenever it changes while nothing is turning
	$effect(() => {
		void [skin, at, mixes];
		dirty = true;
	});

	// drag any of the three to turn them all
	let dragFrom: number | null = null;
	let resume = 0;
	function down(e: PointerEvent) {
		dragFrom = e.clientX;
		spin = false;
		clearTimeout(resume);
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function move(e: PointerEvent) {
		if (dragFrom === null) return;
		yaw += (e.clientX - dragFrom) * 0.012;
		dragFrom = e.clientX;
		dirty = true;
	}
	function up() {
		if (dragFrom === null) return;
		dragFrom = null;
		resume = window.setTimeout(() => (spin = true), 2500);
	}
</script>

<div class="wild-lab" bind:this={root}>
	<div class="wild-lab__top">
		<b>MUTATE</b>
		<span>
			{#if growing}Growing · step {String(step).padStart(3, '0')}{:else if mix}Ready{:else}Loading{/if}
		</span>
	</div>

	<div
		class="wild-lab__stage"
		role="img"
		aria-label={mix ? `${mix.a.name} and ${mix.b.name}, mixed into ${mix.child.name}` : 'A mix'}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
	>
		<div class="wild-lab__parents">
			<figure class="wild-lab__body wild-lab__body--a">
				<canvas bind:this={canvasA} width="150" height="130"></canvas>
				<figcaption>{mix?.a.name ?? ''}</figcaption>
			</figure>
			<span class="wild-lab__times" aria-hidden="true">×</span>
			<figure class="wild-lab__body wild-lab__body--b">
				<canvas bind:this={canvasB} width="150" height="130"></canvas>
				<figcaption>{mix?.b.name ?? ''}</figcaption>
			</figure>
		</div>
		<figure class="wild-lab__body wild-lab__body--child">
			<canvas bind:this={canvasC} width="300" height="290"></canvas>
			<figcaption>
				<b>{mix?.child.name ?? ''}</b>
				<span>
					<i class="wild-lab__a">{alive[0]}</i> + <i class="wild-lab__b">{alive[1]}</i> cells
				</span>
			</figcaption>
		</figure>
	</div>

	{#if mix}
		<div class="wild-lab__traits">
			{#each TRAITS as trait (trait.key)}
				{@const share = trait.share(mix.child.counts!)}
				<div class="wild-lab__trait">
					<span class="wild-lab__name">{trait.label}</span>
					<span class="wild-lab__bar" class:skinned={skin}>
						<i
							class="wild-lab__a"
							style:width="{pct(share)}%"
							style:background-image={skin ? 'url(' + skins[at]?.[0] + ')' : null}
						>
							<b>{pct(share)}%</b>
						</i>
						<i class="wild-lab__b" style:background-image={skin ? 'url(' + skins[at]?.[1] + ')' : null}>
							<b>{100 - pct(share)}%</b>
						</i>
					</span>
					<span class="wild-lab__value">{Number(mix.child.traits[trait.key]).toFixed(1)}</span>
				</div>
			{/each}
		</div>
	{/if}

	<div class="wild-lab__keys">
		<button type="button" onclick={() => pick(at + 1)} disabled={mixes.length < 2}>Next mix</button>
		<button type="button" onclick={() => start()} disabled={!mix}>Grow again</button>
		<button type="button" aria-pressed={skin} onclick={() => (skin = !skin)} disabled={!mix}>
			{skin ? 'Show cells' : 'Show skin'}
		</button>
	</div>
</div>
