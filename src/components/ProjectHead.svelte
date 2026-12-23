<script lang="ts">
	/**
	 * The standard project header, edge to edge with no frame: words on the left (in line
	 * with the page's text), the project's picture on the right, flush to the screen edge.
	 * The name sits muted above the one-line pitch, which is the headline; the year and
	 * links are parked at the bottom of the text side. The longer description is left to
	 * the page body.
	 * Without a picture it is the text side alone.
	 */
	import type { Project } from '$lib/types';
	import { projectYear } from '$lib/utils/format';
	import { urlFor } from '$lib/utils/image';
	import DitherMedia from './DitherMedia.svelte';
	import Swim from './Swim.svelte';

	interface Props {
		project: Project;
	}

	let { project }: Props = $props();

	// The full scene where there is one (the card's hover picture), else the card picture.
	const picture = $derived(project.hoverImage ?? project.previewImage);
	const src = $derived(picture ? urlFor(picture, project.slug).url() : null);

	// DropTest: a taller cut of the card's shoal of fish swims behind the whole header, words included.
	const fishUrl = $derived(
		project.slug === 'droptest' ? urlFor('hero-fish.png', project.slug).url() : null
	);

	const links = $derived(
		[
			{ label: 'website', href: project.websiteUrl },
			{ label: 'github', href: project.githubLink }
		].filter((l) => l.href)
	);
</script>

<header class="project-head" class:has-media={src}>
	{#if fishUrl}
		<div class="backdrop">
			<Swim src={fishUrl} ratio={2561 / 1280} />
		</div>
	{/if}
	<div class="text">
		<h1>
			<span class="name">{project.title}</span>
			{#if project.subtitle}
				<span class="pitch">{project.subtitle}</span>
			{/if}
		</h1>

		<div class="foot">
			<div class="meta">
				<span>{projectYear(project)}</span>
				{#each links as link (link.label)}
					<a href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>
				{/each}
			</div>
		</div>
	</div>

	{#if src}
		<figure class="media">
			<DitherMedia {src} alt={project.title ?? ''} fill loading="eager" />
		</figure>
	{/if}
</header>

<style>
	.project-head {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		/* Out of the page container to the viewport edges. No frame, no fill. */
		width: 100vw;
		margin: 10px 0 clamp(48px, 5vw, 76px) calc(50% - 50vw);
		/* A hairline and some air mark where the header ends and the write-up starts. */
		padding-bottom: clamp(28px, 3vw, 44px);
		border-bottom: 1px solid var(--rule);
	}

	.project-head.has-media {
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
	}

	/* A moving backdrop runs behind both the words and the picture. */
	.backdrop {
		position: absolute;
		inset: 0;
		z-index: -1;
		opacity: 0.55;
	}

	.text {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 48px;
		/* The words keep the page's left edge. */
		padding: clamp(14px, 1.6vw, 28px) clamp(22px, 3vw, 48px) 2px
			max(var(--pad), calc(50vw - var(--maxw) / 2 + var(--pad)));
	}

	h1 {
		/* Sits in the middle of the space above the footer line, not pinned to the top. */
		margin: auto 0;
		/* The sans at a medium weight: the name and the pitch differ only in colour, so the
		   letters need enough body for that contrast to carry. */
		font-family: var(--font-sans);
		font-weight: 500;
		font-size: clamp(34px, 4.6vw, 96px);
		line-height: 1.02;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}

	.name,
	.pitch {
		display: block;
	}

	.name {
		color: var(--ink-3);
	}

	.pitch {
		color: var(--ink);
	}

	.foot {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 14px;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink-3);
	}

	.meta a {
		color: var(--ink-2);
		transition: color 0.15s;
	}

	.meta a:hover {
		color: var(--amber);
	}

	.media {
		position: relative;
		margin: 0;
		aspect-ratio: 4 / 3;
		min-height: 100%;
		/* On very wide screens the picture stops at one screen tall and crops instead. */
		max-height: calc(100svh - 110px);
	}

	.media :global(.dither-media) {
		background: transparent;
	}

	@media (max-width: 860px) {
		.project-head.has-media {
			grid-template-columns: minmax(0, 1fr);
		}

		.media {
			order: -1;
			min-height: 0;
			max-height: none;
		}

		.text {
			gap: 28px;
			padding: 24px var(--pad) 0;
		}
	}
</style>
