// What: deletes the signed-in member's account: first every file in their own folder of card-banners, then the account
// through delete_my_account(); afterwards it leads to /account-verwijderd/, which signs them out. When it fails a toast
// says so.
// Why: "Account verwijderen" on "Jij › Gegevens"; its dialog only asks, the page deletes. delete_my_account() can only
// delete the account of whoever calls it. The banners go first, through the Storage API (SQL may not remove files); if
// that fails, nothing is deleted yet.
// Use: const deleteAccount = useDeleteAccount(); deleteAccount.mutate(memberId);

'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { CARD_BANNER_BUCKET } from '@/lib/getCardBannerUrl';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Removes every file in the member's own folder of card-banners: each banner with its widths, also one a save failed to
// remove. Supabase removes files only through its Storage API, never in SQL.
const removeOwnBanners = async (memberId: number): Promise<void> => {
	const storage = getSupabase().storage.from(CARD_BANNER_BUCKET);
	const { data: files, error } = await storage.list(String(memberId));

	if (error) {
		throw error;
	}

	if (files.length === 0) {
		return;
	}

	const { error: removeError } = await storage.remove(files.map((file) => `${memberId}/${file.name}`));

	if (removeError) {
		throw removeError;
	}
};

const deleteAccount = async (memberId: number): Promise<void> => {
	await removeOwnBanners(memberId);
	const { error } = await getSupabase().rpc('delete_my_account');

	if (error) {
		throw error;
	}
};

export const useDeleteAccount = () => {
	const router = useRouter();

	return useMutation({
		mutationFn: deleteAccount,
		onSuccess: () => router.replace('/account-verwijderd/'),
		onError: () => notify({
			type: 'error',
			title: 'Je account is niet verwijderd. Probeer het nog eens.',
		}),
	});
};
