<script lang="ts">
	/**
	 * The question pair, one statement at a time. The section pins and each beat replaces
	 * the last as the reader scrolls: the framing line, then today's question, then the
	 * one that matters.
	 *
	 * The deck's flying-pigeon pattern runs behind all three beats.
	 *
	 * Reduced motion and the static copies (storehouse panel, PDF): no pin, all three
	 * beats shown in order.
	 */
	import { progress } from './scroll';
	import PigeonField from './PigeonField.svelte';

	const BEATS = 3;
	let p = $state(0);
	const beat = $derived(Math.min(BEATS - 1, Math.floor(p * BEATS)));
</script>

<section class="qt" use:progress={{ onchange: (v) => (p = v) }}>
	<div class="qt__pin">
		<PigeonField birdColor="#8c1a2b" birdWeight={0.35} birdSpeed={2} />
		<div class="qt__beat" class:is-on={beat === 0}>
			<p class="qt__lead">Real, unedited footage can still be misleading.</p>
		</div>
		<div class="qt__beat" class:is-on={beat === 1}>
			<p class="pg-turn__setup">Tools are getting good at answering</p>
			<p class="pg-turn__q">“Is this image real?”</p>
		</div>
		<div class="qt__beat" class:is-on={beat === 2}>
			<p class="pg-turn__setup">Answering</p>
			<p class="pg-turn__q">“What else captured this moment?”</p>
			<p class="pg-turn__setup">is still done by hand.</p>
		</div>
	</div>
</section>

<style>
	.qt {
		position: relative;
		/* three beats over two viewports of pinned scroll */
		height: 300vh;
		margin-top: clamp(40px, 6vw, 80px);
	}
	.qt__pin {
		position: sticky;
		top: 0;
		height: 100vh;
		display: grid;
		place-items: center;
		padding: 0 var(--pg-gutter);
		/* the flying-pigeon pattern sits behind the beats */
		isolation: isolate;
	}
	.qt__pin > :global(canvas) {
		z-index: -1;
	}
	.qt__beat {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 22px;
		text-align: center;
		opacity: 0;
		transform: translateY(16px);
		transition:
			opacity 0.45s ease,
			transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.qt__beat.is-on {
		opacity: 1;
		transform: none;
	}
	.qt__lead {
		font-family: var(--font-display);
		font-stretch: 112%;
		font-weight: 800;
		font-size: clamp(26px, 3.6vw, 48px);
		line-height: 1.05;
		text-transform: uppercase;
		color: var(--color-white);
		max-width: 20ch;
		text-wrap: balance;
	}
	/* The setup line carries the argument (who answers what), so it reads as the first
	   half of one sentence: same display face as the question, a step smaller. */
	.qt__beat:has(:global(.pg-turn__setup)) {
		gap: clamp(10px, 1.4vw, 18px);
	}
	.qt__beat > :global(p) {
		margin: 0;
	}
	.qt__beat :global(.pg-turn__setup) {
		font-family: var(--font-display);
		font-stretch: 112%;
		font-weight: 800;
		font-size: clamp(22px, 3.4vw, 50px);
		line-height: 1.05;
		letter-spacing: 0;
		color: var(--color-white);
		max-width: 24ch;
		text-wrap: balance;
	}

	/* No pin: all three beats, in order. */
	@media (prefers-reduced-motion: reduce) {
		.qt {
			height: auto;
		}
		.qt__pin {
			position: static;
			height: auto;
			display: flex;
			flex-direction: column;
			gap: clamp(56px, 8vw, 112px);
			padding-top: clamp(80px, 12vw, 160px);
		}
		.qt__beat {
			opacity: 1;
			transform: none;
			transition: none;
		}
	}
	:global(.in-panel) .qt {
		height: auto;
	}
	:global(.in-panel) .qt__pin {
		position: static;
		height: auto;
		display: flex;
		flex-direction: column;
		gap: 56px;
		padding-top: 80px;
	}
	:global(.in-panel) .qt__beat {
		opacity: 1;
		transform: none;
	}
</style>
