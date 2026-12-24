<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import type { PageData } from './$types';
	import type { ProjectMetadata } from '$lib/types';
	import { ditherImages } from '$lib/actions/ditherImages';
	import { imageScrollers } from '$lib/actions/imageScrollers';
	import { lightbox } from '$lib/actions/lightbox';
	import { lazyVideo } from '$lib/actions/lazyVideo';
	import { videoPlayers } from '$lib/actions/videoPlayers';
	import { modelViewers } from '$lib/actions/modelViewers';
	import { wildPage } from '$lib/actions/wildPage';
	import { projectAsset } from '$lib/utils/assets';
	import HeroVideoFill from '../../components/HeroVideoFill.svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const PROJECT_PARAM = 'project';

	let selected: ProjectMetadata | null = $state(
		data.projects.find((project) => project.slug === data.linkedSlug) ?? null
	);
	let panelHtml = $state('');
	let panelLoading = $state(false);
	let listEl: HTMLUListElement | null = $state(null);
	let panelColEl: HTMLDivElement | null = $state(null);
	let desktopPanelTop = $state(0);
	let desktopPanelHeight = $state(0);
	let panelScrollHintDismissed = $state(false);
	let showPanelScrollCue = $state(false);
	let panelExpanded = $state(false);
	let panelFixedTop = $state(0);
	let panelFixedLeft = $state(0);
	let panelFixedWidth = $state(0);
	let panelFixedHeight = $state(0);

	const EXPANDED_HEADER_GAP = 16;
	const EXPANDED_BOTTOM_GAP = 24;

	const PANEL_VISIBLE_ROW_COUNT = 9;
	const MOBILE_BREAKPOINT = 700;

	const projectCount = $derived(data.projects.length);

	// The selected project's hero video, shown behind its panel.
	const hero = $derived.by(() => {
		if (!selected?.heroVideo) return undefined;
		const asset = projectAsset(selected.slug);
		return {
			src: asset(selected.heroVideo),
			poster: selected.heroPoster ? asset(selected.heroPoster) : undefined,
			tone: selected.heroTone
		};
	});
	const selectedIndex = $derived.by(() => {
		if (!selected) {
			return -1;
		}
		const selectedSlug = selected.slug;
		return data.projects.findIndex((project) => project.slug === selectedSlug);
	});

	const panelStartIndex = $derived.by(() => {
		if (selectedIndex < 0) {
			return -1;
		}
		const maxStartIndex = Math.max(0, data.projects.length - PANEL_VISIBLE_ROW_COUNT);
		return Math.min(selectedIndex, maxStartIndex);
	});

	const panelEndIndex = $derived.by(() => {
		if (panelStartIndex < 0) {
			return -1;
		}
		return Math.min(data.projects.length - 1, panelStartIndex + PANEL_VISIBLE_ROW_COUNT - 1);
	});

	function syncUrl(slug: string | null) {
		const url = new URL(window.location.href);
		if (slug) {
			url.searchParams.set(PROJECT_PARAM, slug);
		} else {
			url.searchParams.delete(PROJECT_PARAM);
		}
		replaceState(url, {});
	}

	async function openProject(project: ProjectMetadata) {
		if (selected?.slug === project.slug) {
			closePanel();
			return;
		}
		selected = project;
		syncUrl(project.slug);
		await loadPanel(project);
	}

	async function loadPanel(project: ProjectMetadata) {
		panelHtml = '';
		panelLoading = true;
		panelScrollHintDismissed = false;
		showPanelScrollCue = false;
		void tick().then(() => {
			if (panelColEl) {
				panelColEl.scrollTop = 0;
			}
			updatePanelScrollCue();
		});
		try {
			const res = await fetch(`/api/project-content/${project.slug}`);
			const html = res.ok
				? ((await res.json()) as { html: string }).html
				: res.status === 403
					? '<p>This project is restricted. Press <kbd>⌘K</kbd> and enter the passcode to read it.</p>'
					: '<p>Couldn’t load this project right now.</p>';
			if (selected?.slug === project.slug) {
				panelHtml = html;
			}
		} finally {
			if (selected?.slug === project.slug) {
				panelLoading = false;
			}
		}
	}

	onMount(() => {
		if (!selected) {
			// Drop unknown/stale slugs so the URL reflects what's on screen.
			if (data.linkedSlug) {
				syncUrl(null);
			}
			return;
		}
		const project = selected;
		void loadPanel(project);
		void tick().then(() => {
			const index = data.projects.findIndex((p) => p.slug === project.slug);
			const row = listEl?.querySelectorAll<HTMLElement>('.list-item .row')[index];
			row?.scrollIntoView({ block: 'center' });
		});
	});

	function updateDesktopPanelGeometry() {
		if (
			typeof window === 'undefined' ||
			window.innerWidth <= MOBILE_BREAKPOINT ||
			!selected ||
			!listEl
		) {
			desktopPanelTop = 0;
			desktopPanelHeight = 0;
			return;
		}

		if (panelExpanded) {
			const workspaceEl = listEl.closest('.workspace');
			const headerEl = document.querySelector('.nav-wrapper');
			const wsRect = workspaceEl?.getBoundingClientRect();
			const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 0;
			const top = headerBottom + EXPANDED_HEADER_GAP;
			panelFixedTop = top;
			panelFixedLeft = wsRect ? wsRect.left : 0;
			panelFixedWidth = wsRect ? wsRect.width : 0;
			panelFixedHeight = Math.max(0, window.innerHeight - top - EXPANDED_BOTTOM_GAP);
			return;
		}

		if (panelStartIndex < 0 || panelEndIndex < 0) {
			desktopPanelTop = 0;
			desktopPanelHeight = 0;
			return;
		}

		const rows = listEl.querySelectorAll<HTMLButtonElement>('.list-item .row');
		const startRow = rows[panelStartIndex];
		const endRow = rows[panelEndIndex];
		if (!startRow || !endRow) {
			desktopPanelTop = 0;
			desktopPanelHeight = 0;
			return;
		}

		const listRect = listEl.getBoundingClientRect();
		const startRect = startRow.getBoundingClientRect();
		const endRect = endRow.getBoundingClientRect();

		desktopPanelTop = Math.max(0, startRect.top - listRect.top);
		desktopPanelHeight = Math.max(0, endRect.bottom - startRect.top);
	}

	function updatePanelScrollCue() {
		if (
			typeof window === 'undefined' ||
			window.innerWidth <= MOBILE_BREAKPOINT ||
			!selected ||
			!panelColEl
		) {
			showPanelScrollCue = false;
			return;
		}

		const hasOverflow = panelColEl.scrollHeight - panelColEl.clientHeight > 10;
		const nearBottom =
			panelColEl.scrollTop + panelColEl.clientHeight >= panelColEl.scrollHeight - 8;
		showPanelScrollCue = hasOverflow && !nearBottom && !panelScrollHintDismissed;
	}

	function handlePanelScroll() {
		if (!panelColEl) {
			return;
		}
		if (panelColEl.scrollTop > 8) {
			panelScrollHintDismissed = true;
		}
		updatePanelScrollCue();
	}

	function isCompressedRow(index: number) {
		return panelStartIndex >= 0 && index >= panelStartIndex && index <= panelEndIndex;
	}

	$effect(() => {
		selectedIndex;
		panelStartIndex;
		panelEndIndex;
		panelHtml;
		panelLoading;
		panelExpanded;
		void tick().then(() => {
			updateDesktopPanelGeometry();
			updatePanelScrollCue();
		});
	});

	$effect(() => {
		if (typeof window === 'undefined') {
			return;
		}
		const handleResize = () => {
			updateDesktopPanelGeometry();
			updatePanelScrollCue();
		};
		window.addEventListener('resize', handleResize);
		return () => {
			window.removeEventListener('resize', handleResize);
		};
	});

	$effect(() => {
		if (typeof document === 'undefined') {
			return;
		}
		document.body.style.overflow = panelExpanded ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	});

	function closePanel() {
		selected = null;
		syncUrl(null);
		panelScrollHintDismissed = false;
		showPanelScrollCue = false;
		panelExpanded = false;
	}

	function toggleExpand() {
		panelExpanded = !panelExpanded;
		panelScrollHintDismissed = false;
		void tick().then(() => {
			if (panelColEl) {
				panelColEl.scrollTop = 0;
			}
			updateDesktopPanelGeometry();
			updatePanelScrollCue();
		});
	}

	function formatDate(date: Date) {
		return new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
	}
</script>

<svelte:head>
	<title>{selected ? `${selected.title} – Storehouse` : 'Storehouse'} – Ben Cooper</title>
	<meta
		name="description"
		content={selected?.subtitle ??
			'A dense archive of every project — big, small, and half-finished.'}
	/>
</svelte:head>

<div class="site">
	<div class="sec-head">
		<span class="label">/ storehouse</span>
		<span class="count">{String(projectCount).padStart(2, '0')} projects</span>
	</div>

	<div class="workspace" class:has-panel={!!selected}>
		<!-- panel is absolutely positioned and aligned to a row window on desktop -->
		<div
			class="panel-col"
			class:expanded={panelExpanded}
			bind:this={panelColEl}
			onscroll={handlePanelScroll}
			aria-hidden={!selected}
			style:top={selected ? `${panelExpanded ? panelFixedTop : desktopPanelTop}px` : '0px'}
			style:height={selected ? `${panelExpanded ? panelFixedHeight : desktopPanelHeight}px` : '0px'}
			style:left={panelExpanded ? `${panelFixedLeft}px` : null}
			style:width={panelExpanded ? `${panelFixedWidth}px` : null}
		>
			<div class="panel-inner" class:on-hero-video={hero} data-hero-tone={hero?.tone}>
				{#if selected}
					{#if hero}
						<HeroVideoFill
							src={hero.src}
							poster={hero.poster}
							height={`${panelExpanded ? panelFixedHeight : desktopPanelHeight}px`}
						/>
					{/if}
					<div class="panel-head">
						<div class="panel-titles">
							<h2>{selected.title}</h2>
							{#if selected.subtitle}
								<p class="panel-sub">{selected.subtitle}</p>
							{/if}
						</div>
						<div class="panel-actions">
							<button
								class="icon-btn"
								onclick={toggleExpand}
								aria-label={panelExpanded ? 'Contract panel' : 'Expand panel'}
							>
								{#if panelExpanded}
									<svg
										width="13"
										height="13"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path d="M8 3v3a2 2 0 0 1-2 2H3" />
										<path d="M21 8h-3a2 2 0 0 1-2-2V3" />
										<path d="M3 16h3a2 2 0 0 1 2 2v3" />
										<path d="M16 21v-3a2 2 0 0 1 2-2h3" />
									</svg>
								{:else}
									<svg
										width="13"
										height="13"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path d="M8 3H5a2 2 0 0 0-2 2v3" />
										<path d="M21 8V5a2 2 0 0 0-2-2h-3" />
										<path d="M3 16v3a2 2 0 0 0 2 2h3" />
										<path d="M16 21h3a2 2 0 0 0 2-2v-3" />
									</svg>
								{/if}
							</button>
							<button class="icon-btn" onclick={closePanel} aria-label="Close panel">×</button>
						</div>
					</div>

					{#if selected.websiteUrl || selected.githubLink || selected.instagramLink || selected.onshapeLink || selected.downloadableFile}
						<div class="panel-links">
							{#if selected.websiteUrl}
								<a href={selected.websiteUrl} target="_blank" rel="noopener noreferrer"
									>website ↗</a
								>
							{/if}
							{#if selected.githubLink}
								<a href={selected.githubLink} target="_blank" rel="noopener noreferrer">github ↗</a
								>
							{/if}
							{#if selected.instagramLink}
								<a href={selected.instagramLink} target="_blank" rel="noopener noreferrer"
									>instagram ↗</a
								>
							{/if}
							{#if selected.onshapeLink}
								<a href={selected.onshapeLink} target="_blank" rel="noopener noreferrer"
									>onshape ↗</a
								>
							{/if}
							{#if selected.downloadableFile}
								<a href="/cms-assets/projects/{selected.slug}/{selected.downloadableFile}" download>
									download ↓
								</a>
							{/if}
						</div>
					{/if}

					<div class="panel-body">
						<div class="main-description">{selected.mainDescription}</div>
						{#if panelLoading}
							<p class="loading">loading…</p>
						{:else if panelHtml}
							<div class="article-body in-panel" use:ditherImages use:imageScrollers use:lightbox use:lazyVideo use:videoPlayers use:modelViewers use:wildPage>{@html panelHtml}</div>
						{/if}
					</div>
				{/if}
			</div>
			{#if showPanelScrollCue}
				<div class="panel-scroll-cue" aria-hidden="true">
					<span>Scroll for more</span>
				</div>
			{/if}
		</div>

		<ul class="list" bind:this={listEl}>
			{#each data.projects as project, index}
				<li class="list-item">
					<button
						class="row"
						class:active={selected?.slug === project.slug}
						class:compressed={isCompressedRow(index)}
						onclick={() => openProject(project)}
						type="button"
					>
						<span class="cell-date">{project.ongoing ? 'Ongoing' : formatDate(project.date)}</span>
						<span class="cell-title">{project.title ?? ''}</span>
						<span class="cell-sub">{project.subtitle ?? ''}</span>
						<span class="cell-arrow">↗</span>
					</button>
				</li>
				{#if selected?.slug === project.slug}
					<li class="accordion-panel">
						<div class="accordion-inner" class:on-hero-video={hero} data-hero-tone={hero?.tone}>
							{#if hero}
								<HeroVideoFill src={hero.src} poster={hero.poster} />
							{/if}
							<div class="panel-head">
								<div class="panel-titles">
									<h2>{selected.title}</h2>
									{#if selected.subtitle}
										<p class="panel-sub">{selected.subtitle}</p>
									{/if}
								</div>
								<button class="close-btn" onclick={closePanel} aria-label="Close panel">×</button>
							</div>

							{#if selected.websiteUrl || selected.githubLink || selected.instagramLink || selected.onshapeLink || selected.downloadableFile}
								<div class="panel-links">
									{#if selected.websiteUrl}
										<a href={selected.websiteUrl} target="_blank" rel="noopener noreferrer"
											>website ↗</a
										>
									{/if}
									{#if selected.githubLink}
										<a href={selected.githubLink} target="_blank" rel="noopener noreferrer"
											>github ↗</a
										>
									{/if}
									{#if selected.instagramLink}
										<a href={selected.instagramLink} target="_blank" rel="noopener noreferrer"
											>instagram ↗</a
										>
									{/if}
									{#if selected.onshapeLink}
										<a href={selected.onshapeLink} target="_blank" rel="noopener noreferrer"
											>onshape ↗</a
										>
									{/if}
									{#if selected.downloadableFile}
										<a
											href="/cms-assets/projects/{selected.slug}/{selected.downloadableFile}"
											download
										>
											download ↓
										</a>
									{/if}
								</div>
							{/if}

							<div class="panel-body">
								{#if panelLoading}
									<p class="loading">loading…</p>
								{:else if panelHtml}
									<div class="article-body in-panel" use:ditherImages use:imageScrollers use:lightbox use:lazyVideo use:videoPlayers use:modelViewers use:wildPage>{@html panelHtml}</div>
								{/if}
							</div>
						</div>
					</li>
				{/if}
			{/each}
		</ul>
	</div>
</div>

<style>
	.sec-head {
		margin-top: 0;
		border-top: 0;
	}

	/* ===== LAYOUT ===== */
	.workspace {
		position: relative;
		--desktop-panel-width: min(50vw, 640px);
	}

	.panel-col {
		position: absolute;
		right: 0;
		top: 0;
		width: 0;
		height: 0;
		overflow-x: hidden;
		overflow-y: auto;
		z-index: 2;
		transition:
			width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
			height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
			top 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
		background: rgba(17, 17, 20, 0.6);
		backdrop-filter: blur(8px);
		border: 1px solid var(--rule);
		scrollbar-width: thin;
		scrollbar-color: var(--ink-2) rgba(255, 255, 255, 0.04);
	}

	.panel-col::-webkit-scrollbar {
		width: 8px;
	}

	.panel-col::-webkit-scrollbar-track {
		background: rgba(255, 255, 255, 0.04);
	}

	.panel-col::-webkit-scrollbar-thumb {
		background: color-mix(in oklab, var(--ink-2) 82%, var(--amber) 18%);
		border: 2px solid rgba(0, 0, 0, 0);
		background-clip: padding-box;
		border-radius: 999px;
	}

	.panel-col::-webkit-scrollbar-thumb:hover {
		background: color-mix(in oklab, var(--ink) 72%, var(--amber) 28%);
	}

	.panel-scroll-cue {
		position: sticky;
		bottom: 0;
		display: flex;
		justify-content: center;
		padding: 26px 0 10px;
		pointer-events: none;
		background: linear-gradient(
			to bottom,
			rgba(0, 0, 0, 0) 0%,
			color-mix(in oklab, var(--bg) 88%, black 12%) 68%
		);
	}

	.panel-scroll-cue span {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: color-mix(in oklab, var(--ink-3) 76%, var(--amber) 24%);
		padding: 4px 8px;
		border: 1px solid color-mix(in oklab, var(--rule) 74%, var(--amber) 26%);
		border-radius: 999px;
		background: color-mix(in oklab, var(--bg) 80%, black 20%);
	}

	.workspace.has-panel .panel-col {
		width: var(--desktop-panel-width);
	}

	.panel-col.expanded {
		position: fixed;
		right: auto;
		z-index: 25;
	}

	/* Over a hero video: content above the video, and dark text for a light video. */
	.on-hero-video {
		position: relative;
	}

	.on-hero-video > :global(:not(.hero-fill)) {
		position: relative;
		z-index: 1;
	}

	.on-hero-video[data-hero-tone='dark'] :is(.panel-titles h2, .panel-sub, .panel-links a, .main-description) {
		color: #24121f;
	}

	.on-hero-video[data-hero-tone='dark'] :is(.panel-sub, .main-description) {
		color: rgba(36, 18, 31, 0.78);
	}

	.on-hero-video[data-hero-tone='dark'] :is(.panel-head, .panel-links a, .close-btn, .icon-btn) {
		border-color: rgba(36, 18, 31, 0.25);
	}

	.on-hero-video[data-hero-tone='dark'] :is(.close-btn, .icon-btn) {
		color: #24121f;
	}

	.panel-col .panel-inner.on-hero-video .panel-head {
		background: transparent;
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
	}

	/* Dark titles need a light pane behind them once the dark passage scrolls under. */
	.panel-col .panel-inner.on-hero-video[data-hero-tone='dark'] .panel-head {
		background: rgba(226, 208, 220, 0.55);
	}

	.panel-inner {
		--panel-pad: 20px;
		width: var(--desktop-panel-width);
		padding: 0 var(--panel-pad) 18px;
		box-sizing: border-box;
	}

	.panel-col.expanded .panel-inner {
		width: 100%;
	}

	/* The title row stays pinned while the panel's content scrolls under it. */
	.panel-col .panel-inner .panel-head {
		position: sticky;
		top: 0;
		z-index: 3;
		margin-left: -20px;
		margin-right: -20px;
		padding: 18px 20px;
		background: color-mix(in oklab, var(--bg) 82%, black 18%);
	}

	/* ===== LIST ===== */
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--rule);
	}

	.list-item {
		overflow: hidden;
	}

	.main-description {
		display: block;
		margin-bottom: 12px;
		font-size: 14px;
		color: var(--ink-2);
	}

	.row {
		display: flex;
		align-items: baseline;
		gap: 20px;
		width: 100%;
		padding: 14px 6px;
		border-bottom: 1px solid var(--rule);
		text-align: left;
		cursor: pointer;
		color: var(--ink);
		background: rgba(17, 17, 20, 0.5);
		backdrop-filter: blur(4px);
		transition: background 0.12s;
	}

	.row:hover {
		background: rgba(23, 23, 28, 0.7);
	}

	.row.active {
		background: rgba(251, 191, 36, 0.04);
	}

	.cell-date {
		flex-shrink: 0;
		width: 64px;
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--ink-3);
		letter-spacing: 0.04em;
	}

	.cell-title {
		flex-shrink: 0;
		font-size: 15px;
		font-weight: 500;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		transition: color 0.15s;
	}

	.row.active .cell-title {
		color: var(--amber);
	}

	.cell-sub {
		flex: 1;
		min-width: 0;
		font-size: 13px;
		color: var(--ink-3);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.cell-arrow {
		flex-shrink: 0;
		margin-left: auto;
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--ink-3);
		transition:
			color 0.15s,
			transform 0.2s;
	}

	.row:hover .cell-arrow,
	.row.active .cell-arrow {
		color: var(--amber);
		transform: translate(2px, -2px);
	}

	/* ===== PANEL ===== */
	.panel-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 16px;
		padding-bottom: 18px;
		border-bottom: 1px solid var(--rule);
		margin-bottom: 18px;
	}

	.panel-titles h2 {
		font-family: var(--font-display);
		font-size: 20px;
		font-weight: 400;
		line-height: 1.1;
		letter-spacing: -0.02em;
		margin: 0;
	}

	.panel-sub {
		margin: 6px 0 0;
		font-size: 13px;
		color: var(--ink-3);
		line-height: 1.4;
	}

	.close-btn {
		flex-shrink: 0;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		border: 1px solid var(--rule);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 16px;
		line-height: 1;
		color: var(--ink-3);
		transition:
			border-color 0.15s,
			color 0.15s;
	}

	.close-btn:hover {
		border-color: var(--rule-2);
		color: var(--ink);
	}

	.panel-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-shrink: 0;
	}

	.icon-btn {
		flex-shrink: 0;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		border: 1px solid var(--rule);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 14px;
		line-height: 1;
		color: var(--ink-3);
		cursor: pointer;
		transition:
			border-color 0.15s,
			color 0.15s;
	}

	.icon-btn:hover {
		border-color: var(--rule-2);
		color: var(--ink);
	}

	.panel-links {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
		margin-bottom: 20px;
	}

	.panel-links a {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--ink-3);
		border: 1px solid var(--rule);
		border-radius: 20px;
		padding: 4px 10px;
		transition:
			border-color 0.15s,
			color 0.15s;
	}

	.panel-links a:hover {
		border-color: var(--amber);
		color: var(--amber);
	}

	.loading {
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--ink-3);
		padding: 20px 0;
	}

	/* ===== RESPONSIVE ===== */
	@media (max-width: 960px) {
		.workspace {
			--desktop-panel-width: 340px;
		}
	}

	@media (min-width: 701px) {
		.accordion-panel {
			display: none;
		}

		.workspace.has-panel .row.compressed {
			width: calc(100% - var(--desktop-panel-width));
		}
	}

	@media (max-width: 700px) {
		.panel-col {
			display: none;
		}

		.list-item {
			overflow: visible;
		}

		.cell-sub {
			display: none;
		}

		.accordion-panel {
			overflow: visible;
			list-style: none;
		}

		.accordion-inner {
			--panel-pad: 6px;
			padding: 18px 6px 18px 6px;
			border-bottom: 1px solid var(--rule);
		}

		.panel-head {
			display: flex;
			justify-content: space-between;
			align-items: flex-start;
			gap: 16px;
			padding-bottom: 18px;
			border-bottom: 1px solid var(--rule);
			margin-bottom: 18px;
		}

		.panel-titles h2 {
			font-family: var(--font-display);
			font-size: 20px;
			font-weight: 400;
			line-height: 1.1;
			letter-spacing: -0.02em;
			margin: 0;
		}

		.panel-sub {
			margin: 6px 0 0;
			font-size: 13px;
			color: var(--ink-3);
			line-height: 1.4;
		}

		.close-btn {
			flex-shrink: 0;
			width: 26px;
			height: 26px;
			border-radius: 50%;
			border: 1px solid var(--rule);
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 16px;
			line-height: 1;
			color: var(--ink-3);
			transition:
				border-color 0.15s,
				color 0.15s;
		}

		.close-btn:hover {
			border-color: var(--rule-2);
			color: var(--ink);
		}

		.panel-links {
			display: flex;
			gap: 6px;
			flex-wrap: wrap;
			margin-bottom: 20px;
		}

		.panel-links a {
			font-family: var(--font-mono);
			font-size: 10px;
			letter-spacing: 0.05em;
			text-transform: uppercase;
			color: var(--ink-3);
			border: 1px solid var(--rule);
			border-radius: 20px;
			padding: 4px 10px;
			transition:
				border-color 0.15s,
				color 0.15s;
		}

		.panel-links a:hover {
			border-color: var(--amber);
			color: var(--amber);
		}

		.loading {
			font-family: var(--font-mono);
			font-size: 12px;
			color: var(--ink-3);
			padding: 20px 0;
		}
	}
</style>
