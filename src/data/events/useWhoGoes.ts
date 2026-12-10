// What: who goes to a few events and how many places are left, brought up to date in the browser, by the event's slug.
// Why: the build writes them into the page (loadEventTimeline), but they change with every signup, so the Agenda block
// and an event's page ask again when the page opens and lay the answer over what was built. A file of its own, apart
// from loadWhoGoes: the build's server code imports the loader, and refuses a module that uses React's hooks.
// Use: const live = useWhoGoes([slug]).get(slug);

import { useEffect, useState } from 'react';

import { loadWhoGoes } from '@/data/events/whoGoes';
import type { WhoGoes } from '@/data/events/whoGoes';

// Who goes to these events and the places left, by slug. Until the answer is in, when it fails, or where there is no
// Supabase (Storybook), the map is empty and a block shows what its props say.
export const useWhoGoes = (slugs: string[]): Map<string, WhoGoes> => {
	const [bySlug, setBySlug] = useState(() => new Map<string, WhoGoes>());
	// One string, so a new array with the same slugs on every render does not ask again.
	const slugList = slugs.join(',');

	useEffect(() => {
		if (!slugList || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
			return undefined;
		}

		let isCurrent = true;

		// The Supabase client is imported here, after the page has drawn, instead of at the top of the file: every page of
		// the site is one route, and Next.js gives all its client components one set of scripts, so a static import would
		// make every page load the whole client (sign-in included) before it is ready.
		import('@/data/supabase')
			.then(({ getSupabase }) => loadWhoGoes(getSupabase(), slugList.split(',')))
			.then((next) => {
				if (isCurrent) {
					setBySlug(next);
				}
			})
			// What was built stays: the live numbers only add to it.
			.catch(() => undefined);

		return () => {
			isCurrent = false;
		};
	}, [slugList]);

	return bySlug;
};
