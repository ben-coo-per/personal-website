<script lang="ts">
	import { onMount } from 'svelte';
	import { decode, draw, finish, grow, type Body, type RawMix } from './voxel';

	// WILD's card: a kind mixed in the game, on the game's LCD. Still at rest; while the card
	// is hovered it grows again (bone, flesh, then skin) and turns.

	interface Props {
		running?: boolean;
		alt?: string;
	}
	let { running = false, alt = '' }: Props = $props();

	const GROW_MS = 2600;
	let canvas: HTMLCanvasElement | undefined = $state();
	let body: Body | null = null;
	let ready = $state(false);
	// three-quarters on, head towards the viewer
	let yaw = 0.5;
	let frame = 0;
	let last = 0;
	let since = 0;
	let growing = false;

	function paint(step = Infinity) {
		if (!canvas || !body) return;
		draw(canvas.getContext('2d')!, body, { yaw, step, skin: true, owners: [[0, 0, 0], [0, 0, 0]] });
	}

	function tick(now: number) {
		frame = requestAnimationFrame(tick);
		if (!body || now - last < 50) return;
		yaw += Math.min(0.2, (now - last) / 1000) * 0.5;
		last = now;
		const t = Math.min(1, (now - since) / GROW_MS);
		if (growing && t >= 1) {
			growing = false;
			finish(body);
		}
		paint(growing ? Math.round(t * body.steps) : Infinity);
	}

	$effect(() => {
		if (!ready || !body) return;
		if (!running || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		grow(body);
		growing = true;
		since = last = performance.now();
		frame = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(frame);
			growing = false;
			if (body) finish(body);
			paint();
		};
	});

	onMount(() => {
		let gone = false;
		import('./bodies.json').then((data) => {
			if (gone) return;
			body = decode((data.default as { mixes: RawMix[] }).mixes[0].child);
			paint();
			ready = true;
		});
		return () => {
			gone = true;
		};
	});
</script>

<div class="wild-card" class:ready role="img" aria-label={alt}>
	<canvas bind:this={canvas} width="280" height="210"></canvas>
</div>

<style>
	.wild-card {
		position: absolute;
		inset: 0;
		background:
			repeating-linear-gradient(to bottom, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 3px),
			#111a20;
		opacity: 0;
		transition: opacity 0.3s;
	}
	.wild-card.ready {
		opacity: 1;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		image-rendering: pixelated;
	}
</style>
