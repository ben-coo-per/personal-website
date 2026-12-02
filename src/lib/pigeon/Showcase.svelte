<script lang="ts">
	/**
	 * Hardware: the title and its Details toggle, then the exploded view large and pinned,
	 * with scroll setting its frame. The pin runs three viewports so the scrub is slow.
	 *
	 * The scrub sets `currentTime` on the existing video. Seeks are chained, never
	 * stacked: a new target waits for the previous seek to land.
	 *
	 * Reduced motion and the static copies (storehouse panel, PDF): no pin, and the
	 * exploded view as a normal video with controls.
	 */
	import { progress, span } from './scroll';
	import Details from './Details.svelte';
	import type { Pillar } from './content';

	let { asset, hardware }: { asset: (file: string) => string; hardware: Pillar } = $props();

	let p = $state(0);
	let still = $state(false);
	$effect(() => {
		still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
	});
	// A short hold at each end, so the assembled and exploded states both get a moment.
	const scrub = $derived(span(p, 0.06, 0.94));

	let video: HTMLVideoElement | undefined = $state();
	let pending: number | null = null;
	const seek = (t: number) => {
		if (!video || !video.duration) return;
		if (video.seeking) {
			pending = t;
			return;
		}
		const at = t * (video.duration - 0.05);
		if (Math.abs(video.currentTime - at) > 0.01) video.currentTime = at;
	};
	const onSeeked = () => {
		if (pending === null) return;
		const t = pending;
		pending = null;
		seek(t);
	};
	// The playhead eases toward the scroll position each frame instead of jumping to it,
	// so coarse wheel steps glide. (The clip is encoded with every frame a keyframe, so
	// each seek is a single decode.)
	let shown = 0;
	let raf = 0;
	const follow = () => {
		const d = scrub - shown;
		shown = Math.abs(d) < 0.0005 ? scrub : shown + d * 0.2;
		seek(shown);
		raf = Math.abs(scrub - shown) > 0 ? requestAnimationFrame(follow) : 0;
	};
	$effect(() => {
		void scrub;
		if (still || raf) return;
		raf = requestAnimationFrame(follow);
	});
	$effect(() => () => cancelAnimationFrame(raf));
</script>

<section class="sc" class:is-still={still} aria-label="The PIGEON hardware">
	<div class="sc__head">
		<h2 class="pg-pillar__label">{hardware.label}</h2>
		<Details highlights={hardware.highlights} />
	</div>

	<div class="sc__track" use:progress={{ onchange: (v) => (p = v) }}>
		<div class="sc__stage" data-no-lightbox>
			<video
				bind:this={video}
				src={asset('v2-explode.mp4')}
				poster={asset('v2-explode-poster.webp')}
				muted
				playsinline
				preload="auto"
				controls={still}
				disablepictureinpicture
				onloadedmetadata={() => !still && seek(scrub)}
				onseeked={onSeeked}
				aria-label="The PIGEON device coming apart into its parts"
			></video>
		</div>
	</div>
</section>

<style>
	.sc {
		margin-top: clamp(80px, 12vw, 160px);
	}
	.sc__head {
		max-width: 1280px;
		margin: 0 auto;
		padding: 0 var(--pg-gutter);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 22px;
	}

	/* three viewports of pinned scroll for a seven-second clip */
	.sc__track {
		position: relative;
		height: 400vh;
	}
	.sc__stage {
		position: sticky;
		top: 0;
		height: 100vh;
		display: grid;
		place-items: center;
		padding: clamp(64px, 9vh, 96px) var(--pg-gutter) clamp(8px, 2vh, 24px);
		box-sizing: border-box;
		/* the clip sits on black and is screen-blended; the pinned layer is its own blend
		   group, so it carries the page colour */
		isolation: isolate;
		background: var(--color-bg);
	}
	.sc__stage video {
		display: block;
		/* the square clip, as large as the pinned viewport allows */
		height: calc(100vh - clamp(64px, 9vh, 96px) - clamp(8px, 2vh, 24px));
		width: auto;
		max-width: 100%;
		object-fit: contain;
		mix-blend-mode: screen;
		pointer-events: none;
	}

	/* Reduced motion, panel and PDF: no pin, a normal video. */
	.sc.is-still .sc__track,
	:global(.in-panel) .sc__track {
		height: auto;
	}
	.sc.is-still .sc__stage,
	:global(.in-panel) .sc__stage {
		position: static;
		height: auto;
		padding-top: 40px;
	}
	.sc.is-still .sc__stage video,
	:global(.in-panel) .sc__stage video {
		width: 100%;
		max-width: 1100px;
		height: auto;
		pointer-events: auto;
	}
</style>
