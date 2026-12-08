// What: a link to a receipt in the private bucket receipts, valid for an hour, and the same as a query. It throws when
// there is no link, also when the file is not there.
// Why: the bucket is private, so a receipt shows through a signed link. The bucket's policies decide who gets one: the
// member who uploaded it, and Geld. The claims list's side panel, a claim's own page and the pdf of the claims to pay
// all show receipts.
// Use: const receipt = useQuery(receiptUrlQuery(claim.receipt_path)); const url = await loadReceiptUrl(path);

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

// How long a link works, in seconds.
const LINK_LIFETIME = 60 * 60;

export const loadReceiptUrl = async (path: string): Promise<string> => {
	const { data, error } = await getSupabase().storage.from('receipts').createSignedUrl(path, LINK_LIFETIME);

	if (error) {
		throw error;
	}

	return data.signedUrl;
};

// The link under the key ['receipts', path]. It sits outside 'money': approving, paying or rejecting a claim does not
// change its receipt, so a save in Geld leaves the link (and the picture on screen) alone. It counts as fresh for 50
// minutes, less than the hour it works, so a link shown again later is loaded anew before it runs out.
export const receiptUrlQuery = (path: string) => queryOptions({
	queryKey: ['receipts', path],
	queryFn: () => loadReceiptUrl(path),
	staleTime: 50 * 60 * 1000,
});
