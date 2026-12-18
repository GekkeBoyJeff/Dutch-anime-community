// What: sends the site's contact form through submit_form_message() and returns its answer; ContactForm turns a refusal
// into text (PT429: too many forms within the hour).
// Why: submit_form_message() is the only way into form_messages. It checks every field, drops what a bot filled in, and
// limits the forms per hour per e-mail address, per internet address and in total; RLS lets only the Oyabun read a
// form back. A file of its own, apart from forms.ts: every page of the site loads it, so it stays free of TanStack
// Query.
// Use: const { error } = await submitFormMessage({ topic, name, email, discord_handle, subject, message, page, fields,
// website, form_name });

import type { Database } from '@/types/database.types';

export const submitFormMessage = async (message: Database['public']['Functions']['submit_form_message']['Args']) => {
	// The Supabase client is imported when someone sends, instead of at the top of the file: every page of the site is
	// one route, and Next.js gives all its client components one set of scripts, so a static import would make every
	// page load the whole client before it is ready.
	const { getSupabase } = await import('@/data/supabase');

	return getSupabase().rpc('submit_form_message', message);
};
