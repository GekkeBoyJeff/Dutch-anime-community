// What: sends a new claim: the receipt goes up into the member's own folder of the receipts bucket, then the claim is
// added, and the member's claims load again; it returns the new claim's id. When it fails a toast says whether the
// photo or the claim did not go.
// Why: "Jij › Declaraties › Nieuw" sends it. The treasurer gets a notification from a trigger in the database.
// Use: const submit = useSubmitClaim(); submit.mutate(claim, { onSuccess: (id) => router.push(…) });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { resizeImage } from '@/lib/resizeImage';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { ownClaimsQuery } from '../../_data/loadOwnClaims';

// A claim as the form sends it, checked and cleaned up.
type NewClaim = {
	// The member's id: the folder of their receipts.
	memberId: number;
	// The photo or pdf of the receipt.
	receipt: File;
	// The event it was for; null for "Algemeen".
	eventId: number | null;
	description: string;
	amountCents: number;
	receiptDate: string;
	// The account to pay it to; null to agree on it with the treasurer.
	iban: string | null;
	accountHolder: string | null;
};

// Thrown when the receipt did not go up, so the toast says the photo failed rather than the claim.
class ReceiptNotUploadedError extends Error {}

const submitClaim = async (claim: NewClaim): Promise<number> => {
	const supabase = getSupabase();
	// The receipt goes into the member's own folder: the bucket's policy only lets them write there. A photo of it is
	// made smaller first; a PDF goes up as it is.
	const receipt = await resizeImage(claim.receipt, 2000, 2000);
	const extension = receipt.name.split('.').pop()?.toLowerCase() ?? 'jpg';
	const path = `${claim.memberId}/${crypto.randomUUID()}.${extension}`;
	const upload = await supabase.storage.from('receipts').upload(path, receipt, { contentType: receipt.type });

	if (upload.error) {
		throw new ReceiptNotUploadedError(upload.error.message);
	}

	const { data, error } = await supabase
		.from('expense_claims')
		.insert({
			event_id: claim.eventId,
			description: claim.description,
			amount_cents: claim.amountCents,
			receipt_date: claim.receiptDate,
			receipt_path: path,
			iban: claim.iban,
			account_holder: claim.accountHolder,
		})
		.select('id')
		.single();

	if (error) {
		throw error;
	}

	return data.id;
};

export const useSubmitClaim = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: submitClaim,
		onSuccess: (_id, claim) => queryClient.invalidateQueries({ queryKey: ownClaimsQuery(claim.memberId).queryKey }),
		onError: (error) => notify({
			type: 'error',
			title: error instanceof ReceiptNotUploadedError
				? 'De foto is niet geüpload. Probeer het opnieuw.'
				: 'Niet ingediend. Probeer het opnieuw.',
		}),
	});
};
