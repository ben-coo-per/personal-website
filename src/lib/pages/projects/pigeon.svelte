<script lang="ts">
	import type { FreeformPageProps } from '.';
	import ScrollFizzle from '$lib/pigeon/ScrollFizzle.svelte';
	import Multitruchet from '$lib/pigeon/Multitruchet.svelte';
	import LivePattern from '$lib/pigeon/LivePattern.svelte';
	import ProcessTimeline from '$lib/pigeon/ProcessTimeline.svelte';
	import Showcase from '$lib/pigeon/Showcase.svelte';
	import Details from '$lib/pigeon/Details.svelte';
	import QuestionTurn from '$lib/pigeon/QuestionTurn.svelte';
	import FieldMap from '$lib/pigeon/FieldMap.svelte';
	import { progress, span, smooth } from '$lib/pigeon/scroll';
	import revealClip from '$lib/pigeon/assets/reveal-clip.webp';
	import { pillars, captures, fieldMap, prototyping } from '$lib/pigeon/content';

	let { asset }: FreeformPageProps = $props();

	// The page wears the presentation's look (see the .pigeon rules in log.css). Order:
	// what it is, the device and its decoder, the question, the process it shortens,
	// the product, the live pattern, the field test, the prototyping, the close.

	const pillar = (id: string) => pillars.find((p) => p.id === id)!;
	// The decoder demo is a slow screen recording: play it at 4x by default (the
	// viewer can still change it from the controls). defaultPlaybackRate survives loads.
	const playAt = (video: HTMLVideoElement, rate: number) => {
		video.defaultPlaybackRate = rate;
		video.playbackRate = rate;
	};

	const hardware = pillar('hardware');
	const patternPillar = pillar('pattern');

	// The pattern transition into the wrist shot: a tall section with a sticky frame.
	let revealP = $state(0);
	const fizzle = $derived(span(revealP, 0.08, 0.55));
	const wrist = $derived(smooth(span(revealP, 0.55, 0.72)));

	// The pattern's top edge as it scrolls in: a stepped, wave-like silhouette cut on
	// the 66-across tile grid, which fills in tile by tile as the section pins (it pins
	// at about p = 0.31), so no ragged band is left at the top of the screen.
	const GRID = 66;
	const EDGE_ROWS = 7;
	const edgeShape = (() => {
		let seed = 7;
		const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
		return Array.from({ length: GRID }, (_, c) => {
			const wave = Math.sin((c / GRID) * Math.PI * 3 + 0.8) * 0.5 + 0.5;
			return Math.min(1, Math.max(0, 0.15 + wave * 0.7 + rand() * 0.18));
		});
	})();
	let revealW = $state(1328);
	const edgeK = $derived(1 - smooth(span(revealP, 0.12, 0.31)));
	const edgeMask = $derived.by(() => {
		const tile = revealW / GRID;
		const h = EDGE_ROWS * tile;
		let d = `M0 ${EDGE_ROWS}`;
		edgeShape.forEach((v, c) => {
			const y = Math.round(v * EDGE_ROWS * edgeK);
			d += ` L${c} ${y} L${c + 1} ${y}`;
		});
		d += ` L${GRID} ${EDGE_ROWS} Z`;
		const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${GRID} ${EDGE_ROWS}' preserveAspectRatio='none' shape-rendering='crispEdges'><path d='${d}'/></svg>`;
		const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
		return `${url} 0 0 / 100% ${h}px no-repeat, linear-gradient(#000, #000) 0 ${h}px / 100% 100% no-repeat`;
	});

	let pattern: LivePattern | undefined = $state();
	let patternStatus = $state('default');
</script>

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&family=IBM+Plex+Mono:wght@300;400;500&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="pigeon">
	<!-- ───────────── 1. hero ───────────── -->
	<section class="pg-hero">
		<a class="pg-hero__back" href="/projects">← projects</a>
		<!-- Same shape and type as the site's standard project header (ProjectHead.svelte):
		     name muted above the pitch, the year and one line at the bottom, the picture on the right. -->
		<div class="pg-head">
			<div class="pg-head__text">
				<h1 class="pg-head__title">
					<span class="pg-head__name">PIGEON</span>
					<span class="pg-head__pitch">Turns where you are into a pattern</span>
				</h1>
				<div class="pg-head__foot">
					<span class="pg-head__year">2026</span>
					<p class="pg-head__sub">
						Any footage that shows the pattern becomes searchable by time and place.
					</p>
				</div>
			</div>
			<!-- the angled V2 render: the face and the embossed PIGEON both read -->
			<figure class="pg-head__media" data-no-lightbox>
				<img src={asset('v2-hero.webp')} alt="Render of the PIGEON marker" fetchpriority="high" />
			</figure>
		</div>
	</section>

	<!-- ───────────── 2. wrist photo and decoder demo ───────────── -->
	<!-- The pattern resolves into the wrist shot as it scrolls (open question O7: this
	     transition's photo is flagged for Ben). -->
	<section class="pg-reveal" use:progress={{ mode: 'cover', onchange: (p) => (revealP = p) }}>
		<div class="pg-reveal__frame" data-no-lightbox bind:clientWidth={revealW}>
			<!-- The field the footage resolves out of: without it, tiles not yet revealed
			     show the bare page as flat dark squares. Same grid as the fizzle. Both
			     canvases share the stepped top edge; the wrist photo does not. -->
			<div class="pg-reveal__art" style:mask={edgeMask} style:-webkit-mask={edgeMask}>
				<Multitruchet
					preset="background"
					bg="transparent"
					fg="#2c2c2a"
					rootGrid={66}
					maxDepth={1}
					bgLineWeight={0.25}
				/>
				<ScrollFizzle
					src={revealClip}
					progress={fizzle}
					clip={fizzle}
					rootGrid={66}
					maxDepth={1}
					opacity={1 - 0.45 * wrist}
				/>
			</div>
			<div
				class="pg-reveal__wrist"
				role="img"
				aria-label="The PIGEON device worn on a wrist"
				style:opacity={wrist}
				style:background-image="url({asset('reveal-wrist.webp')})"
			></div>
		</div>
	</section>

	<section class="pg-wrap pg-demo">
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			use:playAt={4}
			src={asset('decode-demo.mp4')}
			poster={asset('decode-demo-poster.webp')}
			controls
			preload="none"
			playsinline
		></video>
		<p class="pg-caption">
			Demo of the decoder tool taking a photo of the PIGEON marker and decoding the time and
			location
		</p>
	</section>

	<!-- ───────────── 3. question pair ───────────── -->
	<QuestionTurn />

	<!-- ───────────── 4. process visual ───────────── -->
	<ProcessTimeline />

	<!-- ───────────── 5. hardware ───────────── -->
	<Showcase {asset} {hardware} />

	<!-- ───────────── 6. live pattern ───────────── -->
	<section class="pg-wrap pg-pat" id="pillar-pattern">
		<div class="pg-pat__head">
			<h2 class="pg-pillar__label">{patternPillar.label}</h2>
			<Details highlights={patternPillar.highlights} />
		</div>
		<div class="pg-pat__media">
			<LivePattern
				bind:this={pattern}
				size={392}
				showReadout
				onstate={(s) => (patternStatus = s.status)}
				class="pg-live"
			>
				{#snippet overlay()}
					{#if patternStatus !== 'live'}
						<button
							class="pg-encode"
							type="button"
							disabled={patternStatus === 'locating'}
							onclick={() => pattern?.locate()}
						>
							<span class="pg-encode__pin" aria-hidden="true"></span>
							<span class="pg-encode__text">
								<b>
									{patternStatus === 'locating'
										? 'Encoding…'
										: patternStatus === 'denied'
											? 'No location, try again'
											: 'Make your own pattern'}
								</b>
								<small>Stamp where you are</small>
							</span>
						</button>
					{/if}
				{/snippet}
			</LivePattern>
		</div>
	</section>

	<!-- ───────────── 7. field test ───────────── -->
	<section class="pg-wrap">
		<FieldMap {asset} {captures} map={fieldMap} />
	</section>

	<!-- ───────────── 8. prototyping ───────────── -->
	<section class="pg-wrap pg-proto" aria-labelledby="pg-proto-title">
		<h2 class="pg-pillar__label pg-proto__title" id="pg-proto-title">Process</h2>
		{#each prototyping as lane}
			<div class="pg-lane">
				<div class="pg-lane__head">
					<h3 class="pg-h3">{lane.name}</h3>
					<p class="pg-small">{lane.blurb}</p>
				</div>
				<div class="pg-lane__grid">
					{#each lane.shots as [file, label]}
						<figure>
							<img src={asset(file)} alt={`${lane.name}: ${label}`} loading="lazy" />
							<figcaption>{label}</figcaption>
						</figure>
					{/each}
				</div>
			</div>
		{/each}
	</section>

	<!-- ───────────── 9. close ───────────── -->
	<section class="pg-conclusion">
		<p class="pg-conclusion__statement">PIGEON makes corroboration</p>
		<p class="pg-conclusion__payoff">
			<span class="pg-conclusion__word">SEARCHABLE</span>
			<Multitruchet
				preset="text"
				text="SEARCHABLE"
				color="--color-accent"
				bg="transparent"
				fg="transparent"
				fontFamily="var(--font-display)"
				fontWeight={800}
				tracking={0.02}
				textLineWeight={0.28}
				rootGrid={40}
				maxDepth={2}
				animate
				seeds={[1, 7, 42, 99, 420]}
				transitionMs={4000}
				holdMs={1200}
				fps={30}
				class="pg-conclusion__fill"
			/>
		</p>
	</section>
</div>

<style>
	/* Page-only additions and overrides to the .pigeon rules in log.css. Scoped to this
	   component, so nothing here reaches another page. */

	/* Type floors: labels at least 12px, full sentences at least 16px. */
	.pigeon {
		--type-label: 12px;
	}
	.pigeon :global(.pg-caption),
	.pigeon :global(.pg-facts dd) {
		font-size: 16px;
	}
	.pigeon :global(.pg-facts dt),
	.pigeon :global(.pg-encode__text small),
	.pigeon :global(.pg-lane__grid figcaption) {
		font-size: 12px;
	}

	/* 1. hero: words left, the render right, edge to edge with no frame */
	.pg-head {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		margin-inline: calc(-1 * var(--pg-gutter));
		padding-bottom: clamp(28px, 3vw, 44px);
		border-bottom: 1px solid var(--rule);
	}
	.pg-head__text {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 48px;
		/* The words keep the site's left edge, as on every other project page. */
		padding: clamp(14px, 1.6vw, 28px) clamp(22px, 3vw, 48px) 2px
			max(var(--pad), calc(50vw - var(--maxw) / 2 + var(--pad)));
	}
	/* In the storehouse panel there is no page edge to line up with. */
	:global(.article-body.in-panel) .pg-head__text {
		padding-left: var(--pg-gutter);
	}
	.pg-head__title {
		/* Sits in the middle of the space above the footer line, not pinned to the top. */
		margin: auto 0;
		font-family: var(--font-sans);
		font-weight: 500;
		font-size: clamp(34px, 4.6vw, 96px);
		line-height: 1.06;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	.pg-head__name,
	.pg-head__pitch {
		display: block;
	}
	.pg-head__name {
		color: var(--ink-3);
	}
	.pg-head__pitch {
		color: var(--ink);
	}
	.pg-head__foot {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.pg-head__year {
		font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace;
		font-size: 11px;
		letter-spacing: 0.06em;
		color: var(--ink-3);
	}
	.pg-head__sub {
		margin: 0;
		font-family: var(--font-sans);
		font-size: 15px;
		line-height: 1.45;
		color: var(--ink-2);
		max-width: 40ch;
	}
	.pg-head__media {
		position: relative;
		margin: 0;
		aspect-ratio: 4 / 3;
		min-height: 100%;
		max-height: calc(100svh - 110px);
		overflow: hidden;
	}
	/* a cut-out with real alpha: no placeholder box behind it */
	.pg-head__media :global(.dither-media) {
		position: absolute;
		inset: 0;
		display: block;
		height: 100%;
		background: transparent;
	}
	/* not clickable: the site's lightbox cursor rule doesn't know about data-no-lightbox */
	.pg-head__media :global(img) {
		cursor: auto;
	}
	.pg-head__media img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		filter: drop-shadow(0 24px 48px rgba(0, 0, 0, 0.6));
		/* the render carries wide transparent margins: scale past them so the device
		   itself, not the canvas, sets the size */
		transform: scale(1.15);
		transform-origin: 50% 52%;
	}
	@media (max-width: 860px) {
		.pg-head {
			grid-template-columns: minmax(0, 1fr);
		}
		.pg-head__media {
			order: -1;
			min-height: 0;
			max-height: none;
		}
		.pg-head__text {
			gap: 28px;
			padding: 24px var(--pg-gutter) 0;
		}
	}
	/* the demo's play overlay: no running time under the button (it plays at 4x, so the
	   clip's real length would mislead) */
	.pg-demo :global(.video-player__time) {
		display: none;
	}

	/* 2. the demo sits straight after the wrist shot */
	.pg-demo {
		padding-top: clamp(40px, 6vw, 80px);
	}
	.pg-demo .pg-caption {
		margin-top: -24px;
		text-align: center;
	}

	/* 6. live pattern: title and toggle on top, like Hardware, the pattern below */
	.pg-pat__head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 22px;
	}
	.pg-pat__media {
		width: min(100%, 560px);
		margin: 0 auto;
	}
	.pg-pat__media :global(.pg-live) {
		max-width: none;
	}
	/* the place badge covered part of the pattern; the readout below already names it */
	.pg-pat__media :global(.lp__status) {
		display: none;
	}
	/* the readout as one ruled row under the pattern: lat, lon, then time and its window */
	.pg-pat__media :global(.lp__readout) {
		grid-template-columns: auto auto minmax(0, 1fr);
		gap: 0 40px;
		padding-top: 14px;
		border-top: var(--border-default);
	}
	.pg-pat__media :global(.lp__readout .lp__time) {
		grid-column: auto;
	}
	.pg-pat__media :global(.lp__readout dt) {
		margin-bottom: 4px;
	}
	.pg-pat__media :global(.lp__readout dd) {
		font-size: 16px;
	}
	.pg-pat__media :global(.lp__readout .lp__note) {
		margin-top: 4px;
		white-space: nowrap;
		font-size: 12px;
	}
	:global(.in-panel) .pg-pat__media {
		display: none;
	}

	/* 9. close: SEARCHABLE larger and tucked under the line above it */
	.pigeon :global(.pg-conclusion__statement) {
		margin-bottom: clamp(8px, 1.4vw, 20px);
	}
	.pigeon :global(.pg-conclusion__word) {
		font-size: clamp(48px, 12.2vw, 190px);
		letter-spacing: 0.02em;
		line-height: 1;
	}

	/* 2. the pattern transition's art layer (see edgeMask) */
	.pg-reveal__art {
		position: absolute;
		inset: 0;
	}

	/* 8. prototyping: each row is one strip of thumbnails that scrolls sideways */
	.pg-proto {
		gap: 0;
	}
	.pg-proto__title {
		margin: 0 0 clamp(20px, 3vw, 36px);
	}
	.pg-proto :global(.pg-lane) {
		padding: 22px 0;
		align-items: center;
	}
	.pg-proto :global(.pg-lane__grid) {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x proximity;
		scrollbar-width: thin;
		scrollbar-color: #3a3a38 transparent;
		padding-bottom: 10px;
		/* the last thumbnails fade at the edge, so the strip reads as continuing */
		mask-image: linear-gradient(to right, #000 calc(100% - 64px), transparent);
	}
	.pg-proto :global(.pg-lane__grid figure) {
		--thumb: clamp(112px, 10.5vw, 150px);
		flex: 0 0 var(--thumb);
		scroll-snap-align: start;
		/* the site's article styles give figures a large margin */
		margin: 0;
		/* some photos carry a fixed width; don't let them widen their thumbnail */
		min-width: 0;
		padding: 0;
	}
	/* square thumbnails, even before they load (the placeholder is taller) */
	.pg-proto :global(.pg-lane__grid .dither-media) {
		display: block;
		width: var(--thumb);
		height: var(--thumb);
		overflow: hidden;
		min-height: 0;
	}
	.pg-proto :global(.pg-lane__grid) {
		align-items: flex-start;
	}
	.pg-proto :global(.pg-lane__grid img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.pg-proto :global(.pg-lane__grid figure:last-child) {
		margin-right: 56px;
	}
	/* static copies (panel, PDF) can't scroll: wrap instead */
	:global(.in-panel) .pg-proto :global(.pg-lane__grid) {
		flex-wrap: wrap;
		overflow: visible;
		mask-image: none;
	}
</style>
