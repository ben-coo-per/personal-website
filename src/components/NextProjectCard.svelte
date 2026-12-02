<script lang="ts">
	import { urlFor } from '$lib/utils/image';
	import type { Project } from '$lib/types';
	import { projectYear } from '$lib/utils/format';

	let hovering: boolean = $state(false);
	interface Props {
		project: Project;
		scrollTransition?: boolean;
	}

	let { project, scrollTransition = false }: Props = $props();

	const gotoProject = () => {
		window.location.href = `/projects/${project.slug}`;
	};
	// The hover image, when a project has one, is the full photo (a card image can be a
	// cutout with no background).
	let bgFile = $derived(project.hoverImage || project.previewImage);
	let projectBGImage = $derived(bgFile ? urlFor(bgFile, project.slug).url() : null);

	// Scrolling the card into view fades the image partly in; hovering shows it fully.
	let card: HTMLButtonElement | undefined = $state();
	let near = $state(false);
	$effect(() => {
		if (!card) return;
		const io = new IntersectionObserver(([e]) => (near = e.isIntersecting), {
			threshold: 0.35
		});
		io.observe(card);
		return () => io.disconnect();
	});
	let shown = $derived(hovering || scrollTransition ? 1 : near ? 0.35 : 0);
</script>

<!-- I still want the card images to be preloaded so I'm going to handle that here -->
<img class="hidden" src={projectBGImage} alt="" />
<button
	bind:this={card}
	class="group cursor-pointer block w-full border-b relative text-left border-gray-500 px-6 py-12 hover:text-amber-200 bg-custom-black bg-opacity-0 transition-all h-full"
	class:py-40={scrollTransition}
	class:border-t={scrollTransition}
	onclick={gotoProject}
	onmouseenter={() => (hovering = true)}
	onmouseleave={() => (hovering = false)}
>
	<div class="text-gray-100 flex flex-col gap-1 relative z-20" class:text-white={hovering}>
		<h3 class="text-md">{projectYear(project)}</h3>
		<h4 class="text-4xl font-display">
			{project.title}
		</h4>
		<h3 class="text-2xl">{project.subtitle || ''}</h3>
	</div>
	<div
		class="absolute inset-0 z-10 bg-gradient-to-r from-custom-black from-5% via-transparent via-80% to-custom-black to-98% transition-opacity duration-500"
		style:opacity={shown ? 1 : 0}
	></div>
	{#if projectBGImage}
		<div
			class="absolute inset-0 bg-cover bg-center transition-opacity duration-500"
			style:opacity={shown}
			style="background-image: url({projectBGImage})"
		></div>
	{:else}
		<div
			class="absolute inset-0 bg-repeat bg-gradient-to-r from-pink-500 to-cyan-600 transition-opacity duration-500"
			style:opacity={shown}
		></div>
	{/if}
</button>
