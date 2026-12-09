// What: loads the signed-in member's push choice per kind of notification, as a query; a kind without a row is on.
// Why: "Jij › Meldingen" shows a switch per kind. The choices live in notification_preferences, where RLS lets a member
// read and change only their own rows, so the select needs no filter on the member.
// Use: const choices = useQuery(pushChoicesQuery());

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

export type NotificationKind = Database['public']['Enums']['notification_kind'];

const loadPushChoices = async (): Promise<Record<NotificationKind, boolean>> => {
	const { data, error } = await getSupabase().from('notification_preferences').select('kind, push');

	if (error) {
		throw error;
	}

	const choices: Record<NotificationKind, boolean> = {
		events: true,
		reminders: true,
		waitlist: true,
		surveys: true,
		mail: true,
		// Your own expense claims (rejected, paid) have no switch here: they answer something you did yourself.
		expense_claims: true,
		// A warn has no switch either: it is something the member must hear about.
		moderation: true,
		// Nor a new internal role from "Beheer": it changes what you may do in the dashboard.
		internal_roles: true,
		// Nor a page sent for approval, approved or sent back: it answers something you sent or must decide.
		content: true,
	};

	for (const preference of data) {
		choices[preference.kind] = preference.push;
	}

	return choices;
};

// The choices under the key ['me', 'push-choices'], which useSavePushChoice changes and loads again.
export const pushChoicesQuery = () => queryOptions({
	queryKey: ['me', 'push-choices'],
	queryFn: loadPushChoices,
});
