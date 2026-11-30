<script lang="ts">
	import { urlFor } from '$lib/utils/image';
	import type { ProjectMetadata } from '$lib/types';
	import DitherMedia from './DitherMedia.svelte';

	interface Props {
		projects: ProjectMetadata[];
	}

	let { projects }: Props = $props();

	const count = $derived(projects.length);

	// Oldest and newest year in the storehouse, e.g. "2018–2025".
	const span = $derived.by(() => {
		const years = projects.map((p) => p.date?.getFullYear()).filter((y): y is number => !!y);
		if (!years.length) return '';
		const lo = Math.min(...years);
		const hi = Math.max(...years);
		return lo === hi ? String(lo) : `${lo}–${hi}`;
	});

	// A fanned stack of the most recent storehouse thumbnails.
	const stack = $derived(projects.filter((p) => p.previewImage).slice(0, 5));
</script>

<a class="storehouse" href="/storehouse">
	<div class="copy">
		<div class="meta">
			<span>/ storehouse</span>
			<span class="sep">·</span>
			<span>{String(count).padStart(2, '0')} more projects</span>
			{#if span}<span class="sep">·</span><span>{span}</span>{/if}
		</div>
		<h3>More in the storehouse <span class="arrow">↗</span></h3>
		<p>Older builds, one-offs, and experiments</p>
	</div>

	{#if stack.length}
		<div class="stack" aria-hidden="true">
			{#each stack as project, i}
				<div class="tile" style="--i: {i}; --n: {stack.length}">
					<DitherMedia
						src={urlFor(project.previewImage!, project.slug).url()}
						alt=""
						aspect="4/3"
						fill
						loading="lazy"
					/>
				</div>
			{/each}
		</div>
	{/if}
</a>

<style>
	.storehouse {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
		align-items: center;
		gap: 32px;
		margin-top: 28px;
		padding: 28px 32px;
		border: 1px dashed var(--rule-2);
		border-radius: var(--radius);
		background:
			radial-gradient(120% 140% at 100% 50%, rgba(251, 191, 36, 0.05), transparent 60%),
			rgba(17, 17, 20, 0.5);
		backdrop-filter: blur(4px);
		overflow: hidden;
		transition:
			border-color 0.2s,
			background-color 0.2s,
			transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.storehouse:hover {
		border-color: var(--rule-2);
		border-style: solid;
		transform: translateY(-2px);
	}

	.copy {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--ink-3);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}

	.sep {
		opacity: 0.6;
	}

	h3 {
		font-size: 26px;
		line-height: 1.1;
		letter-spacing: -0.02em;
		margin: 4px 0 0;
		font-weight: 500;
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.arrow {
		font-family: var(--font-mono);
		color: var(--ink-3);
		font-size: 16px;
		transition:
			transform 0.25s,
			color 0.25s;
	}

	.storehouse:hover .arrow {
		transform: translate(3px, -3px);
		color: var(--amber);
	}

	p {
		margin: 4px 0 0;
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink-2);
		max-width: 44ch;
	}

	/* Fanned thumbnails: overlapped at rest, spread on hover. */
	.stack {
		position: relative;
		height: 150px;
	}

	.tile {
		--mid: calc((var(--n) - 1) / 2);
		--off: calc(var(--i) - var(--mid));
		position: absolute;
		top: 50%;
		left: 50%;
		width: 150px;
		aspect-ratio: 4 / 3;
		border: 1px solid var(--rule-2);
		border-radius: 8px;
		overflow: hidden;
		background: var(--bg-3);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
		z-index: calc(10 - var(--i));
		transform: translate(-50%, -50%) translateX(calc(var(--off) * 52px))
			rotate(calc(var(--off) * 4deg));
		filter: brightness(0.78);
		transition:
			transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1),
			filter 0.3s;
	}

	.storehouse:hover .tile {
		transform: translate(-50%, -50%) translateX(calc(var(--off) * 82px))
			translateY(calc(var(--off) * var(--off) * 3px)) rotate(calc(var(--off) * 6deg));
		filter: none;
	}

	@media (max-width: 960px) {
		.storehouse {
			grid-template-columns: 1fr;
			gap: 24px;
		}
	}

	@media (max-width: 600px) {
		.storehouse {
			padding: 22px 20px;
		}
		h3 {
			font-size: 22px;
		}
		.tile {
			width: 112px;
		}
		.stack {
			height: 120px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.storehouse,
		.tile,
		.arrow {
			transition: none;
		}
	}
</style>
