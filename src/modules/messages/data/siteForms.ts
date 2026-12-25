// The contact forms on the live pages of the site: each with its name, its page and the questions an editor added to
// it. "Berichten › Formulieren" compares a form someone sent with them, to tell whether that form still stands on its
// page, moved, changed its questions or left the site. Every signed-in member may read the live pages and their blocks.

import { getSupabase } from '@/data/supabase';
import type { ContactFormContent } from '@/materials/contentBlocks/ContactForm/ContactForm';
import type { PageBlock } from '@/modules/content/lib/pageVersion';
import { listAddedQuestions } from '@/modules/messages/lib/contactFormFields';

// A contact form on a live page: its name, the page's own address ("/help-mee") and the labels of its added questions.
export type SiteForm = {
	name: string;
	path: string;
	questions: string[];
};

// Loads the forms on the live pages. A hidden block is not on the site, and a form without a name cannot be told apart,
// so neither counts.
export const loadSiteForms = async (): Promise<SiteForm[]> => {
	const { data } = await getSupabase()
		.from('pages')
		.select('path, live_version:page_versions!pages_live_version_id_fkey (blocks)')
		.not('live_version_id', 'is', null)
		.throwOnError();

	return data.flatMap((page) => {
		const blocks = (page.live_version?.blocks ?? []) as PageBlock[];

		return blocks.flatMap((block) => {
			const form = block.props.form as ContactFormContent | undefined;

			if (block.block !== 'ContactForm' || block.hidden || !form?.name) {
				return [];
			}

			return [{
				name: form.name,
				path: page.path,
				questions: listAddedQuestions(form.fields),
			}];
		});
	});
};
