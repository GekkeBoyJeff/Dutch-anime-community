// Edge Function kofi-webhook: Ko-fi calls it for every donation to DAC's Ko-fi page, and it stores the donation as an
// income of kind 'kofi' with the donor's Ko-fi name (Geld › Inkomsten); once the treasurer links that name to a member,
// it counts for the member's supporter tier. Ko-fi sends a form with one field, data, holding the payment as JSON, and
// retries a webhook that did not get a 200: kofi_transaction_id is unique in public.incomes, so a second arrival of the
// same payment is ignored.
//
// Answers, as JSON { status }: stored (also when it was already); not_configured (KOFI_VERIFICATION_TOKEN is
// missing), unauthorized (the verification token does not match) and bad_request (no readable payment, or one that does
// not fit kofiPayment.schema.js), storing nothing; error (the database refused).

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import { validate } from 'npm:jsonschema@1.5.0';

import { errorResponse, statusResponse } from '../_shared/respond.ts';
import { kofiPaymentSchema } from './kofiPayment.schema.js';

// The part of Ko-fi's payment that DAC keeps, as Ko-fi sends it; what passes besides is in kofiPayment.schema.js. Ko-fi
// also sends the e-mail address, the message and more: those are not stored.
type KofiPayment = {
	verification_token: string;
	kofi_transaction_id: string;
	from_name: string;
	amount: string;
	timestamp: string;
	type: string;
};

// Reads Ko-fi's form: the field data, as JSON. Undefined when it is missing or not JSON.
const readPayment = async (req: Request): Promise<Partial<KofiPayment> | undefined> => {
	const form = await req.formData().catch(() => undefined);
	const data = form?.get('data');

	if (typeof data !== 'string') {
		return undefined;
	}

	try {
		return JSON.parse(data);
	} catch {
		return undefined;
	}
};

export default {
	// auth: 'none' because Ko-fi cannot send a Supabase key; the verification token below is the check. Storing uses
	// ctx.supabaseAdmin (the secret key), whose grants in migration create_money (in the tag migrations-before-squash)
	// allow adding Ko-fi incomes and nothing else on that table.
	fetch: withSupabase({ auth: 'none' }, async (req, ctx) => {
		const expectedToken = Deno.env.get('KOFI_VERIFICATION_TOKEN');

		if (!expectedToken) {
			return statusResponse('not_configured', 503);
		}

		const payment = await readPayment(req);

		if (!payment) {
			return statusResponse('bad_request', 400);
		}

		if (payment.verification_token !== expectedToken) {
			return statusResponse('unauthorized', 401);
		}

		// After the token, so a caller without it learns nothing about the shape.
		if (!validate(payment, kofiPaymentSchema).valid) {
			return statusResponse('bad_request', 400);
		}

		// Ko-fi writes the amount as text with a point ("7.50"); the database keeps whole cents.
		const amountCents = Math.round(Number(payment.amount) * 100);

		if (!payment.kofi_transaction_id || !payment.from_name || !payment.timestamp || !(amountCents > 0)) {
			return statusResponse('bad_request', 400);
		}

		const { error } = await ctx.supabaseAdmin
			.from('incomes')
			.upsert(
				{
					kind: 'kofi',
					source: payment.from_name.slice(0, 100),
					// A shop order or a membership is money too; its kind is noted, a plain donation needs no word.
					description: payment.type === 'Donation' ? null : payment.type?.slice(0, 200) ?? null,
					amount_cents: amountCents,
					// The day in the Netherlands, as Geld lists incomes per day.
					received_on: new Date(payment.timestamp).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }),
					kofi_transaction_id: payment.kofi_transaction_id,
				},
				{
					onConflict: 'kofi_transaction_id',
					ignoreDuplicates: true,
				},
			);

		if (error) {
			return errorResponse(error.message);
		}

		return statusResponse('stored', 200);
	}),
};
