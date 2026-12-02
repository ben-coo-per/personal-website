<script lang="ts">
	/**
	 * The verification process as one row of bars. Scrolling through the pinned section
	 * collapses Where, When and Other angles into a single PIGEON bar and shortens Sync,
	 * so the whole timeline visibly gets shorter (14.5 units of bar down to 7.2, about half).
	 * The first view's line runs across the top of the bars; once they have collapsed it
	 * fades out and the second view's line fades into the half of the row that was freed.
	 * Ported from
	 * docs/pigeon-handover/reference/process-visual.html: one progress value drives it all.
	 *
	 * Reduced motion and the static copies (storehouse panel, PDF) get no pin and no
	 * scrubbing: the before and after states are shown stacked, by CSS alone.
	 */
	import { progress, span, smooth } from './scroll';

	type Bar = { label: string; w: number; kind: 'step' | 'slow' };
	const bars: Bar[] = [
		{ label: 'Save', w: 1, kind: 'step' },
		{ label: 'Source', w: 1, kind: 'step' },
		{ label: 'File', w: 1, kind: 'step' },
		{ label: 'Where', w: 3, kind: 'slow' },
		{ label: 'When', w: 2.5, kind: 'slow' },
		{ label: 'Other angles', w: 2.5, kind: 'slow' }
	];
	const first = 'Placing one video in time and space can take hours.';
	const second = 'PIGEON in the frame turns those hours into one lookup.';

	let raw = $state(0);
	let still = $state(false);
	$effect(() => {
		still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
	});
	// Three stops: the first view holds, the bars collapse, then the second view's line.
	const p = $derived(still ? 0 : span(raw, 0.1, 0.55));
	const g = $derived(still ? 0 : smooth(span(raw, 0.66, 0.8)));
</script>

{#snippet timeline(p: number, g: number)}
	<p class="pt__line" style:opacity={1 - g} aria-hidden={g >= 0.5}>{first}</p>
	<!-- the rule under the bars keeps the original length, so the saved time stays visible -->
	<div class="pt__bars" style:--p={p}>
		{#each bars as b (b.label)}
			<div class="pt__seg is-{b.kind}" style:--w={b.w}><div>{b.label}</div></div>
		{/each}
		<div class="pt__seg is-mark"><div><span>PIGEON</span></div></div>
		<div class="pt__seg is-sync"><div>Sync</div></div>
		<div class="pt__seg is-last"><div>Reconstruct</div></div>
		<div class="pt__seg is-rest" aria-hidden="true"></div>
		<p class="pt__gain" style:opacity={g} aria-hidden={g < 0.5}>{second}</p>
	</div>
{/snippet}

<section class="pt" use:progress={{ onchange: (v) => (raw = v) }}>
	<div class="pt__pin">
		<div class="pt__state">{@render timeline(p, g)}</div>
		<div class="pt__state pt__after" aria-hidden="true">{@render timeline(1, 1)}</div>
	</div>
</section>

<style>
	.pt {
		position: relative;
		/* two viewports of pinned scroll: collapse, then the value line */
		height: 300vh;
		margin-top: clamp(40px, 6vw, 80px);
	}
	.pt__pin {
		position: sticky;
		top: 0;
		height: 100vh;
		box-sizing: border-box;
		max-width: 1280px;
		margin: 0 auto;
		padding: 0 var(--pg-gutter);
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 96px;
	}
	.pt__state {
		display: flex;
		flex-direction: column;
		gap: clamp(20px, 3vh, 32px);
	}
	.pt__after {
		display: none;
	}

	/* The first view's line spans the full row, sitting on top of the bars. */
	.pt__line {
		margin: 0;
		font-family: var(--font-display);
		font-stretch: 112%;
		font-weight: 800;
		font-size: clamp(24px, 3.2vw, 44px);
		line-height: 1.05;
		letter-spacing: 0.01em;
		text-transform: uppercase;
		color: var(--color-white);
		text-wrap: balance;
	}

	.pt__bars {
		position: relative;
		display: flex;
		padding-bottom: 14px;
		border-bottom: 1px solid rgba(240, 240, 238, 0.2);
	}
	.pt__seg {
		flex: 1 1 0;
		min-width: 0;
		height: clamp(96px, 16vh, 140px);
		margin-right: 6px;
		overflow: hidden;
		white-space: nowrap;
	}
	.pt__seg > div {
		height: 100%;
		box-sizing: border-box;
		display: flex;
		align-items: flex-end;
		padding: 10px 9px;
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		background: #262624;
		color: #d6d5cf;
	}
	.pt__seg.is-slow {
		flex: calc(var(--w) * (1 - var(--p))) 1 0;
		margin-right: calc(6px * (1 - var(--p)));
		opacity: calc(1 - var(--p));
	}
	.pt__seg.is-slow > div {
		background: var(--color-white);
		color: var(--color-black);
		font-weight: 500;
	}
	.pt__seg.is-mark {
		flex: var(--p) 1 0;
		margin-right: calc(6px * var(--p));
		opacity: var(--p);
	}
	/* the label waits until its bar is wide enough to hold it */
	.pt__seg.is-mark span {
		opacity: clamp(0, calc((var(--p) - 0.75) * 4), 1);
	}
	.pt__seg.is-mark > div {
		background: var(--color-red);
		color: var(--color-white);
		font-weight: 500;
	}
	.pt__seg.is-sync {
		flex: calc(1.5 - 0.3 * var(--p)) 1 0;
	}
	.pt__seg.is-last {
		flex: 2 1 0;
		margin-right: 0;
	}
	.pt__seg.is-rest {
		flex: calc(7.3 * var(--p)) 1 0;
		margin-right: 0;
	}

	/* The value line sits in the half of the row the collapse frees up. */
	.pt__gain {
		position: absolute;
		left: 53%;
		right: 0;
		top: 0;
		height: clamp(96px, 16vh, 140px);
		margin: 0;
		display: flex;
		align-items: flex-end;
		font-family: var(--font-display);
		font-stretch: 112%;
		font-weight: 800;
		font-size: clamp(18px, 2.1vw, 30px);
		line-height: 1.05;
		text-transform: uppercase;
		color: var(--color-white);
		text-wrap: balance;
	}
	@media (max-width: 700px) {
		.pt__gain {
			position: static;
			height: auto;
			margin-top: 20px;
			flex: 0 0 100%;
		}
		.pt__bars {
			flex-wrap: wrap;
		}
		.pt__seg.is-rest {
			display: none;
		}
	}

	/* No pin and no scrubbing: show before and after, stacked. */
	@media (prefers-reduced-motion: reduce) {
		.pt {
			height: auto;
		}
		.pt__pin {
			position: static;
			height: auto;
			padding-top: clamp(80px, 12vw, 160px);
		}
		.pt__after {
			display: flex;
		}
	}
	:global(.in-panel) .pt {
		height: auto;
	}
	:global(.in-panel) .pt__pin {
		position: static;
		height: auto;
	}
	:global(.in-panel) .pt__after {
		display: flex;
	}
</style>
