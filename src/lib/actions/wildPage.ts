import { mount, unmount } from 'svelte';

/**
 * Brings WILD's page to life where it arrives as an HTML string (the storehouse panel):
 * its mixing lab is a component, so the still markup is swapped for a mounted one, and
 * the intro recording is given its source as the page itself would give it.
 */

const PROCESSED = 'wildLive';

export function wildPage(node: HTMLElement) {
	const mounted = new Map<HTMLElement, Record<string, unknown>>();
	let gone = false;

	const lab = (host: HTMLElement) => {
		if (host.dataset[PROCESSED] === 'true') return;
		host.dataset[PROCESSED] = 'true';
		import('$lib/wild/MixLab.svelte').then(({ default: MixLab }) => {
			if (gone || !host.isConnected) return;
			host.replaceChildren();
			mounted.set(host, mount(MixLab, { target: host }));
		});
	};

	const intro = (video: HTMLVideoElement) => {
		if (video.dataset[PROCESSED] === 'true' || video.src || !video.poster) return;
		video.dataset[PROCESSED] = 'true';
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const ua = navigator.userAgent;
		const webkit =
			/iPhone|iPad|iPod/.test(ua) ||
			(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ||
			(/Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR|Firefox|Android/.test(ua));
		video.src = video.poster.replace(/intro_still\.webp(\?.*)?$/, webkit ? 'intro.mov' : 'intro.webm');
		video.defaultPlaybackRate = video.playbackRate = 1.5;
		video.play().catch(() => {});
	};

	const sweep = () => {
		for (const [host, component] of mounted) {
			if (host.isConnected) continue;
			unmount(component);
			mounted.delete(host);
		}
	};

	const scan = () => {
		sweep();
		node.querySelectorAll<HTMLElement>('.wild .wild__lab').forEach(lab);
		node.querySelectorAll<HTMLVideoElement>('.wild .wild__title video').forEach(intro);
	};

	scan();
	const observer = new MutationObserver(scan);
	observer.observe(node, { childList: true });

	return {
		destroy() {
			gone = true;
			observer.disconnect();
			for (const component of mounted.values()) unmount(component);
			mounted.clear();
		}
	};
}
