import { getProjects, getAboutPage, getStorehouseProjects } from '$lib/utils/content';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	const hasRestricted = cookies.get('restrictedAccess') === 'true';
	const [projects, allProjects, about, storehouse] = await Promise.all([
		getProjects(hasRestricted),
		getProjects(true),
		getAboutPage(),
		getStorehouseProjects()
	]);

	const hasRestrictedProjects = allProjects.some((p) => p.isRestricted);

	return {
		projects,
		about,
		storehouse,
		restrictedAccess: hasRestricted,
		hasRestrictedProjects
	};
};
