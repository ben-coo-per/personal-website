<script lang="ts">
	/**
	 * The field test as one map: every decode is a pin, and hovering or focusing a pin
	 * opens its photo large enough to read, with the decode's data underneath. The card
	 * opens away from the nearest edges so it stays on the map.
	 */
	import type { Capture } from './content';

	let {
		asset,
		captures,
		map
	}: {
		asset: (file: string) => string;
		captures: Capture[];
		map: {
			image: string;
			bounds: { north: number; south: number; west: number; east: number };
			aspect: number;
		};
	} = $props();

	const photo = (n: number) => asset(`field-capture-${String(n).padStart(2, '0')}.webp`);
	const pin = (lat: number, lon: number) => {
		const b = map.bounds;
		return {
			x: ((lon - b.west) / (b.east - b.west)) * 100,
			y: ((b.north - lat) / (b.north - b.south)) * 100
		};
	};
	const fmtTime = (iso: string) => {
		const d = new Date(iso);
		const dd = String(d.getUTCDate()).padStart(2, '0');
		const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
		const hh = String(d.getUTCHours()).padStart(2, '0');
		const mi = String(d.getUTCMinutes()).padStart(2, '0');
		return `${dd}.${mm} ${hh}:${mi}Z`;
	};

	let hovered = $state<number | null>(null);
	const hot = $derived(captures.find((c) => c.n === hovered) ?? null);
	const at = $derived(hot ? pin(hot.lat, hot.lon) : null);
</script>

<figure class="fm" style:aspect-ratio={map.aspect}>
	<div
		class="fm__base"
		role="img"
		aria-label="Map of south-west London with the decoded captures pinned"
		style:background-image="url({asset(map.image)})"
	></div>
	{#each captures as c (c.n)}
		{@const p = pin(c.lat, c.lon)}
		<button
			type="button"
			class="fm__pin"
			class:is-hot={hovered === c.n}
			class:is-replay={c.dupOf}
			style:left="{p.x}%"
			style:top="{p.y}%"
			style:--thumb="url({photo(c.n)})"
			onmouseenter={() => (hovered = c.n)}
			onmouseleave={() => (hovered = null)}
			onfocus={() => (hovered = c.n)}
			onblur={() => (hovered = null)}
			aria-label="Capture {c.n}, {c.dupOf ? 'rejected replay' : `leaf ${c.leaf}`}"
		></button>
	{/each}

	{#if hot && at}
		<div
			class="fm__card"
			class:is-left={at.x > 55}
			class:is-replay={hot.dupOf}
			style:left="{at.x}%"
			aria-hidden="true"
		>
			<img src={photo(hot.n)} alt="" data-no-lightbox data-dither-processed />
			<p>
				<b>{hot.dupOf ? `Replay · dup ${hot.dupOf}` : `Leaf #${hot.leaf}`}</b>
				<span>dev {hot.device} · ctr {hot.counter}</span>
				<span>{fmtTime(hot.observed)} · {hot.lat.toFixed(4)}, {hot.lon.toFixed(4)}</span>
			</p>
		</div>
	{/if}

	<figcaption class="pg-caption">Each decode lands as a pin in the evidence browser.</figcaption>
</figure>

<style>
	.fm {
		position: relative;
		width: 100%;
		margin: 0;
	}
	.fm__base {
		position: absolute;
		inset: 0;
		background-size: cover;
		background-position: center;
		border: var(--border-default);
	}
	.fm__pin {
		position: absolute;
		width: clamp(22px, 2.6vw, 34px);
		height: clamp(22px, 2.6vw, 34px);
		transform: translate(-50%, -50%);
		padding: 0;
		border: 1px solid var(--color-white);
		background: var(--thumb) center / cover;
		cursor: pointer;
	}
	/* a replay decodes to the same place as its original: set it beside, not on top */
	.fm__pin.is-replay {
		border-color: #ff4d64;
		margin-left: calc(clamp(22px, 2.6vw, 34px) + 4px);
	}
	.fm__pin.is-hot {
		z-index: 2;
		outline: 2px solid var(--color-white);
		outline-offset: 2px;
	}

	/* The open photo: big enough to read, beside its pin, centred in the map's height so
	   it never runs off the map. */
	.fm__card {
		--gap: 26px;
		position: absolute;
		top: 50%;
		z-index: 3;
		width: clamp(220px, min(28vw, 52vh), 380px);
		transform: translate(var(--gap), -50%);
		background: var(--color-bg);
		border: 1px solid var(--color-white);
		pointer-events: none;
	}
	.fm__card.is-left {
		transform: translate(calc(-100% - var(--gap)), -50%);
	}
	.fm__card.is-replay {
		border-color: #ff4d64;
	}
	.fm__card img {
		display: block;
		width: 100%;
		aspect-ratio: 1 / 1;
		object-fit: cover;
	}
	.fm__card p {
		display: flex;
		flex-direction: column;
		padding: 10px 12px;
		font-size: 12px;
		line-height: 1.5;
		letter-spacing: 0.04em;
		color: #d6d5cf;
	}
	.fm__card b {
		font-weight: 400;
		color: var(--color-white);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.fm__card.is-replay b {
		color: #ff4d64;
	}
	.fm .pg-caption {
		position: absolute;
		top: 100%;
	}
</style>
