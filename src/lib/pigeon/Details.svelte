<script lang="ts">
	/**
	 * A section's spec cards behind a "Details" toggle, collapsed by default. Open, the
	 * cards run across the section's full width as ruled columns.
	 */
	let { highlights }: { highlights: { lead: string; text: string }[] } = $props();
</script>

<details class="dt">
	<summary>Details</summary>
	<dl>
		{#each highlights as h}
			<div>
				<dt>{h.lead}</dt>
				<dd>{h.text}</dd>
			</div>
		{/each}
	</dl>
</details>

<style>
	.dt {
		width: 100%;
	}
	summary {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		padding: 8px 14px;
		border: var(--border-default);
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--color-white);
		cursor: pointer;
		list-style: none;
		user-select: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	/* a plus that turns into a minus when open */
	summary::after {
		content: '+';
		font-size: 14px;
		line-height: 1;
	}
	.dt[open] summary::after {
		content: '−';
	}
	summary:hover {
		border-color: var(--color-white);
	}
	summary:focus {
		outline: none;
	}
	summary:focus-visible {
		outline: 2px solid var(--color-white);
		outline-offset: 3px;
	}

	dl {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 28px 32px;
		margin: 28px 0 0;
		padding: 24px 0 0;
		border-top: var(--border-default);
	}
	dl > div {
		padding-left: 16px;
		border-left: 1px solid var(--color-red);
	}
	dt {
		margin-bottom: 8px;
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--color-text-secondary);
	}
	dd {
		margin: 0;
		font-size: 16px;
		line-height: 1.55;
		color: var(--color-white);
		max-width: 34ch;
	}
</style>
