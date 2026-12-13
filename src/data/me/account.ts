// The signed-in member's account on "Jij › Gegevens": downloading everything kept about them, and deleting it. A member
// can only reach their own: RLS gives them only their own rows, and delete_my_account() only deletes the caller.

import { CARD_BANNER_BUCKET } from '@/data/members/cardBanners';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { downloadFile } from '@/lib/downloadFile';

// First every file in the member's own folder of card-banners (each banner with its widths, also one a save failed to
// remove), through the Storage API, because SQL may not remove files; if that fails, nothing is deleted yet. Then the
// account through delete_my_account().
const deleteAccount = async (memberId: number) => {
	const storage = getSupabase().storage.from(CARD_BANNER_BUCKET).throwOnError();
	// data is typed as possibly null even with throwOnError(); it is a list here.
	const { data: files } = await storage.list(String(memberId));

	if (files?.length) {
		await storage.remove(files.map((file) => `${memberId}/${file.name}`));
	}

	await getSupabase().rpc('delete_my_account').throwOnError();
};

// Deletes the account: "Account verwijderen" on "Jij › Gegevens". The page then leads to /account-verwijderd/, which
// signs them out.
export const useDeleteAccount = () => useSave({
	save: deleteAccount,
	failure: 'Je account is niet verwijderd. Probeer het nog eens.',
	refresh: [],
});

// Everything the member may read about themselves, as one JSON file made in the browser: the profile, internal roles,
// notification choices, notifications and the installs for push. The card token (the secret behind the QR code) is
// left out, so a file that ends up somewhere else cannot be used as the card. Every later module that keeps
// something about a member adds it here. "Download wat we van je hebben" on "Jij › Gegevens" awaits it in its click.
export const downloadOwnData = async (memberId: number) => {
	const supabase = getSupabase();
	const [member, internalRoles, notificationPreferences, notifications, pushSubscriptions] = await Promise.all([
		supabase
			.from('members')
			.select('id, discord_id, discord_name, discord_handle, discord_avatar_url, rank, in_server, display_name, favourite_anime, card_photo, show_on_thank_you_wall, shows_in_who_goes, about, card_banner_path, shows_card_banner, created_at')
			.eq('id', memberId)
			.single()
			.throwOnError(),
		// Filtered on the own member: with access to "Beheer" the same select would return everyone's roles.
		supabase.from('member_internal_roles').select('internal_role, granted_at').eq('member_id', memberId).throwOnError(),
		supabase.from('notification_preferences').select('kind, push').throwOnError(),
		supabase.from('notifications').select('kind, title, body, href, created_at, read_at').throwOnError(),
		supabase.from('push_subscriptions').select('endpoint, created_at').throwOnError(),
	]);

	// RLS returns only the member's own notifications, choices and installs; nobody reads someone else's.
	const file = {
		member: member.data,
		internalRoles: internalRoles.data,
		notificationPreferences: notificationPreferences.data,
		notifications: notifications.data,
		pushSubscriptions: pushSubscriptions.data,
	};

	downloadFile(new Blob([JSON.stringify(file, null, '\t')], { type: 'application/json' }), 'dac-gegevens.json');
};
