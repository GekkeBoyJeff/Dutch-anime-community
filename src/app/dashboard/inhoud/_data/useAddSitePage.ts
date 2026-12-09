// What: adds a page to the site, with a title and an address, opens it in the page editor, and loads the pages again.
// Why: "Nieuwe pagina" on "Inhoud › Pagina's"; the dialog only asks. Only the web developer may add a page (RLS).
// What went wrong shows under the address in the dialog, not in a toast, so the page says it in the call's onError.
// Use: const addPage = useAddSitePage(); addPage.mutate({ title, path }, { onError: (error) => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { getSupabase } from '@/lib/supabase';

import { sitePagesQuery } from './loadSitePages';

// What the dialog sends: the title, and the address it tidied.
type NewSitePage = {
	title: string;
	path: string;
};

// Adds the page, and returns its id.
const addSitePage = async (page: NewSitePage): Promise<number> => {
	const { data, error } = await getSupabase()
		.from('pages')
		.insert(page)
		.select('id')
		.single();

	if (error) {
		throw error;
	}

	return data.id;
};

export const useAddSitePage = () => {
	const queryClient = useQueryClient();
	const router = useRouter();

	return useMutation({
		mutationFn: addSitePage,
		onSuccess: (pageId) => {
			router.push(`/dashboard/inhoud/pagina/?id=${pageId}`);

			return queryClient.invalidateQueries({ queryKey: sitePagesQuery().queryKey });
		},
	});
};
