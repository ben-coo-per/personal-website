<script lang="ts">
	import { onMount } from 'svelte';
	import type { FreeformPageProps } from '.';
	import MixLab from '$lib/wild/MixLab.svelte';

	let { project, asset }: FreeformPageProps = $props();

	// The page wears WILD's look, not this site's: the game's orange field device and its
	// dark LCD (see the .wild rules in log.css). The device picture and the recording of
	// WILD growing are the game's own.
	const site = $derived(project.websiteUrl ?? 'https://wild.bencooper.xyz');

	// The recording carries its own transparency: HEVC for WebKit, VP9 for the rest
	// (neither draws the other's), so the source is chosen here as the game chooses it.
	let intro: HTMLVideoElement | undefined = $state();
	onMount(() => {
		if (!intro || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const ua = navigator.userAgent;
		const webkit =
			/iPhone|iPad|iPod/.test(ua) ||
			(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ||
			(/Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR|Firefox|Android/.test(ua));
		intro.src = asset(webkit ? 'intro.mov' : 'intro.webm');
		intro.defaultPlaybackRate = intro.playbackRate = 1.5;
		intro.play().catch(() => {});
	});
</script>

<div class="wild">
	<section class="wild__hero">
		<div class="wild__device" style:background-image="url({asset('device.webp')})">
			<div class="wild__lcd">
				<div class="wild__lcdtop">
					<b>WILD</b>
					<span class="wild__pips" aria-hidden="true"><i></i><i></i><i></i></span>
					<span>Ready</span>
				</div>
				<h1 class="wild__title">
					<video
						bind:this={intro}
						poster={asset('intro_still.webp')}
						muted
						playsinline
						preload="none"
						aria-hidden="true"
					></video>
					<span class="wild__sr">WILD</span>
				</h1>
			</div>
			<a class="wild__key" href={site} target="_blank" rel="noopener noreferrer" aria-label="Play WILD"></a>
		</div>
		<p class="wild__lede">
			A game where you try to create the fittest in an ecosystem that's always changing.
		</p>
		<a class="wild__btn" href={site} target="_blank" rel="noopener noreferrer">Play WILD ↗</a>
	</section>

	<section class="wild__how">
		<div class="wild__step wild__step--mix">
			<h2>Mix</h2>
			<p>
				Animal or plant, land or sea. Two kinds go in, and something that has never existed grows
				out.
			</p>
		</div>
		<div class="wild__step wild__step--cells">
			<h2>Cells</h2>
			<p>
				A cellular automaton grows the new body cell by cell, and every cell remembers which parent
				it came from. The more of a parent's cells it has, the more it takes after that parent.
			</p>
		</div>
		<div class="wild__lab">
			<MixLab />
		</div>
	</section>

	<section class="wild__world">
		<h2>Then it's out of your hands.</h2>
		<p>
			Every creature is an individual. It eats, hunts, breeds and dies on the world's clock, whether
			or not anyone is watching. Your score is the weight of your kind still alive.
		</p>
		<a class="wild__btn" href={site} target="_blank" rel="noopener noreferrer">Play WILD ↗</a>
	</section>
</div>
