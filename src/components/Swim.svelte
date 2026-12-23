<script lang="ts">
	/**
	 * A wide picture drifting sideways forever behind its parent's content: two copies
	 * side by side, slid left by one copy, so the loop has no seam. Fills its nearest
	 * positioned ancestor. `running` pauses it in place without resetting.
	 */
	interface Props {
		src: string;
		/** Width over height of one copy of the picture. */
		ratio: number;
		running?: boolean;
		/** Seconds for one copy to pass. */
		duration?: number;
	}

	let { src, ratio, running = true, duration = 60 }: Props = $props();
</script>

<div class="swim" aria-hidden="true">
	<div
		class="track"
		class:paused={!running}
		style:aspect-ratio={ratio * 2}
		style:background-image="url('{src}')"
		style:animation-duration="{duration}s"
	></div>
</div>

<style>
	.swim {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.track {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		background-repeat: repeat-x;
		background-size: 50% 100%;
		animation: swim linear infinite;
		will-change: transform;
	}

	.track.paused {
		animation-play-state: paused;
	}

	@keyframes swim {
		to {
			transform: translateX(-50%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.track {
			animation: none;
		}
	}
</style>
