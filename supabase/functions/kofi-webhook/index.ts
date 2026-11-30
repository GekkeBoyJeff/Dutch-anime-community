// Edge Function kofi-webhook: Ko-fi calls it for every donation to DAC's Ko-fi page, and it stores the donation as an
// income of kind 'kofi' with the donor's Ko-fi name (Geld › Inkomsten). When the treasurer links that Ko-fi name to a
// member, the donation counts for the member's supporter tier.
//
// Ko-fi cannot send a Supabase key, so the function itself is open (auth: 'none') and checks Ko-fi's own proof instead:
// the verification token from Ko-fi's webhook settings, which the request carries and which must equal the secret
// KOFI_VERIFICATION_TOKEN. Ko-fi sends a form with one field, data, holding the payment as JSON.
//
// Ko-fi retries a webhook that did not get a 200, so the same payment can arrive more than once. The payment's
// kofi_transaction_id is unique in public.incomes; a second arrival is ignored (on conflict do nothing).
//
// Answers, as JSON { status }:
//   stored          the donation is in incomes (or was already)
//   not_configured  the secret KOFI_VERIFICATION_TOKEN is missing; nothing stored
//   unauthorized    the verification token does not match; nothing stored
//   bad_request     the form has no readable payment
//   error           the database refused

import { withSupabase } from 'npm:@supabase/server@1.9.2';

// The part of Ko-fi's payment that DAC keeps. Ko-fi also sends the e-mail address, the message and more: those are
// not stored.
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
	// ctx.supabaseAdmin (the secret key), whose grants in migration create_money allow adding Ko-fi incomes and nothing
	// else on that table.
	fetch: withSupabase({ auth: 'none' }, async (req, ctx) => {
		const expectedToken = Deno.env.get('KOFI_VERIFICATION_TOKEN');

		if (!expectedToken) {
			return Response.json({ status: 'not_configured' }, { status: 503 });
		}

		const payment = await readPayment(req);

		if (!payment) {
			return Response.json({ status: 'bad_request' }, { status: 400 });
		}

		if (payment.verification_token !== expectedToken) {
			return Response.json({ status: 'unauthorized' }, { status: 401 });
		}

		// Ko-fi writes the amount as text with a point ("7.50"); the database keeps whole cents.
		const amountCents = Math.round(Number(payment.amount) * 100);

		if (!payment.kofi_transaction_id || !payment.from_name || !payment.timestamp || !(amountCents > 0)) {
			return Response.json({ status: 'bad_request' }, { status: 400 });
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
			return Response.json({ status: 'error', message: error.message }, { status: 500 });
		}

		return Response.json({ status: 'stored' });
	}),
};
