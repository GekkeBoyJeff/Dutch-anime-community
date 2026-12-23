// What: who goes to a few events and how many places are left, brought up to date in the browser, by the event's slug.
// Why: the build writes them into the page (loadEventTimeline), but they change with every signup, so the Agenda block
// and an event's page ask again when the page opens and lay the answer over what was built. A file of its own, apart
// from loadWhoGoes: the build's server code imports the loader, and refuses a module that uses React's hooks.
// Use: const live = useWhoGoes([slug]).get(slug);

import { useQuery } from '@tanstack/react-query';

import { loadWhoGoes } from '@/modules/events/data/whoGoes';
import type { WhoGoes } from '@/modules/events/data/whoGoes';

// Who goes to these events and the places left, by slug. Until the answer is in, or when it fails (Storybook refuses
// every request), the map is empty and a block shows what its props say.
export const useWhoGoes = (slugs: string[]): Map<string, WhoGoes> => {
	// One string, so a new array with the same slugs on every render asks nothing again.
	const slugList = slugs.join(',');
	const whoGoes = useQuery({
		queryKey: ['events', 'who-goes', slugList],
		// The Supabase client is imported here, after the page has drawn, instead of at the top of the file: every page of
		// the site is one route, and Next.js gives all its client components one set of scripts, so a static import would
		// make every page load the whole client (sign-in included) before it is ready.
		queryFn: async () => {
			const { getSupabase } = await import('@/data/supabase');

			return loadWhoGoes(getSupabase(), slugList.split(','));
		},
		enabled: slugList !== '',
		// Asked again each time a page opens: the answer holds the visitor's own place, which changes when they sign up
		// in the dashboard, whose cache is another one.
		staleTime: 0,
	});

	// What was built stays: the live numbers only add to it.
	return whoGoes.data ?? new Map<string, WhoGoes>();
};
