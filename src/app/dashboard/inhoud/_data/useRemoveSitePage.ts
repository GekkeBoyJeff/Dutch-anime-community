// What: removes a page from the site, and loads the pages again. A toast says whether it worked.
// Why: "Verwijderen" in the ⋯ of a page on "Inhoud › Pagina's"; the dialog only asks, the page removes. Only the web
// developer may remove a page (RLS).
// Use: const removePage = useRemoveSitePage(); removePage.mutate(page, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { sitePagesQuery } from './loadSitePages';
import type { PageListRow } from './loadSitePages';

const removeSitePage = async (page: PageListRow): Promise<void> => {
	const { error } = await getSupabase().from('pages').delete().eq('id', page.id);

	if (error) {
		throw error;
	}
};

export const useRemoveSitePage = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeSitePage,
		// The toast shows as soon as the page is gone; the removal stays pending until the pages have loaded again.
		onSuccess: (_data, page) => {
			notify({ title: `${page.title} is verwijderd.` });

			return queryClient.invalidateQueries({ queryKey: sitePagesQuery().queryKey });
		},
		onError: () => notify({
			title: 'De pagina is niet verwijderd.',
			type: 'error',
		}),
	});
};
