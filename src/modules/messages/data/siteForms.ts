// The contact forms on the live pages of the site: each with its name, its page and the questions an editor added to
// it. "Berichten › Formulieren" compares a form someone sent with them, to tell whether that form still stands on its
// page, moved, changed its questions or left the site. Every signed-in member may read the live pages and their blocks.

import { getSupabase } from '@/data/supabase';
import type { PageBlock } from '@/modules/content/data/sitePages';
import { listAddedQuestions } from '@/modules/messages/lib/contactFormFields';
import type { SelectProps } from '@/types/shapes';

type SelectOption = Extract<NonNullable<SelectProps['items']>[number], { value: string }>;

// What the form holds: its name for Berichten, its fields as data, the line about your data, and the button. The form
// sends itself to the Oyabun under Berichten, so its fields must include `name`, `email`, `topic` (a choice whose
// values are the topics: 'contact', 'cons', 'partners', 'pers', 'help_mee'), `subject` (a line of text, the title of
// the message in Berichten) and `message`, and may include `discord_handle` (the sender's Discord name, which Berichten
// shows with the form). Any other field goes along under its label and shows in Berichten as a row of its own.
export type ContactFormContent = {
	// Its name in "Berichten › Formulieren" ("Help mee"), which a message takes along so the form is known again on
	// another page; the visitor does not see it. Defaults to none: a message then keeps no form name.
	name?: string;
	// The fields, in order.
	fields: ContactFormField[];
	// The line under the fields, about what happens with your data. May contain a link: 'Meer in de
	// <a href="/privacy/">privacyverklaring</a>.'.
	note?: string;
	// The text on the button: 'Verstuur'.
	submit: string;
};

// One field of the contact form.
export type ContactFormField = {
	// What kind of field: a line of text, an e-mail address, a choice or a message of several lines.
	kind: 'text' | 'email' | 'select' | 'message';
	// The key the value is sent under: 'name'.
	name: string;
	// The label above the field: 'Naam'.
	label: string;
	// The grey text in an empty field: 'Je naam'.
	placeholder?: string;
	// For a choice: the choices to pick from.
	items?: SelectOption[];
	// For a choice: the option chosen at the start.
	defaultValue?: string;
	// The form cannot be sent while this field is empty. Defaults to false.
	required?: boolean;
	// The most characters a text field or a message takes, as the database allows: 200 for the subject. Defaults to
	// no limit.
	maxLength?: number;
	// Takes the whole row from the tablet up. A text field and an e-mail field sit two to a row; a choice and a
	// message always take the whole row. Defaults to false.
	isWide?: boolean;
};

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
