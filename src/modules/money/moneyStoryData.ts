import type { ClaimRow, MoneyClaim } from '@/modules/money/data/claims';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';

// The open claim of Third Member as the expense_claims table gives it; the side panel, the reject dialog and the pdf
// show the same claim.
export const OPEN_CLAIM: ClaimRow = {
	id: 34,
	member_id: 3,
	event_id: 3,
	description: 'Printwerk flyers',
	amount_cents: 1899,
	receipt_date: '2026-12-01',
	receipt_path: '3/bon-flyers.pdf',
	iban: 'NL00BANK0123456789',
	account_holder: 'T. Member',
	status: 'open',
	submitted_at: '2026-12-01T18:00:00Z',
	decided_at: null,
	decided_by: null,
	paid_at: null,
	paid_by: null,
	rejection_reason: null,
	rejection_message: null,
};

// The story member's own claim, open, for no event: Geld cannot decide on it, and "Van jou" on Start lists it.
export const OWN_OPEN_CLAIM: ClaimRow = {
	id: 35,
	member_id: 1,
	event_id: null,
	description: 'Taxi naar de stand',
	amount_cents: 2600,
	receipt_date: '2026-11-30',
	receipt_path: '1/bon-taxi.pdf',
	iban: null,
	account_holder: null,
	status: 'open',
	submitted_at: '2026-11-30T21:00:00Z',
	decided_at: null,
	decided_by: null,
	paid_at: null,
	paid_by: null,
	rejection_reason: null,
	rejection_message: null,
};

// An approved claim of Second Member for the meetup, waiting to be paid; Start lists it among the claims to pay.
export const APPROVED_CLAIM: ClaimRow = {
	id: 33,
	member_id: 2,
	event_id: 2,
	description: 'Prijzen voor de quiz',
	amount_cents: 2350,
	receipt_date: '2026-11-20',
	receipt_path: '2/bon-prijzen.pdf',
	iban: 'NL00BANK0987654321',
	account_holder: 'S. Member',
	status: 'approved',
	submitted_at: '2026-11-20T12:00:00Z',
	decided_at: '2026-11-21T09:00:00Z',
	decided_by: 1,
	paid_at: null,
	paid_by: null,
	rejection_reason: null,
	rejection_message: null,
};

// The open claim of Third Member as Geld shows it, with the name of its event and of who claimed it. The receipt is a
// pdf, so the panel shows the file's name instead of asking storage for a picture.
export const MONEY_CLAIM: MoneyClaim = {
	...OPEN_CLAIM,
	eventName: 'Animecon',
	claimantName: 'Third Member',
};

// The page loads the current year, so every row is dated in it.
export const THIS_YEAR = new Date().getFullYear();

// The events as Geld reads them, newest first: a con, a meetup and a weekly evening. None has a photo, so no picture is
// asked from storage. The stories of Geld and of a member's own claims answer with them; `as const` keeps each kind as
// the word it is, so the stories that take the events shaped (MONEY_EVENT_MAP) can use it.
export const MONEY_EVENTS = [
	{
		id: 3,
		name: 'Animecon',
		kind: 'con',
		starts_at: `${THIS_YEAR}-06-13T10:00:00+02:00`,
		ends_at: `${THIS_YEAR}-06-14T18:00:00+02:00`,
		photo_path: null,
	},
	{
		id: 2,
		name: 'Meetup Utrecht',
		kind: 'meetup',
		starts_at: `${THIS_YEAR}-03-14T13:00:00+01:00`,
		ends_at: `${THIS_YEAR}-03-14T18:00:00+01:00`,
		photo_path: null,
	},
	{
		id: 1,
		name: 'Gamenight',
		kind: 'online',
		starts_at: `${THIS_YEAR}-01-07T20:30:00+01:00`,
		ends_at: null,
		photo_path: null,
	},
] as const;

// The events as the page hands them on, by id: MONEY_EVENTS shaped as moneyEventsQuery shapes them.
export const MONEY_EVENT_MAP = new Map<number, MoneyEvent>(MONEY_EVENTS.map((event) => [event.id, {
	id: event.id,
	name: event.name,
	kind: event.kind,
	startsAt: new Date(event.starts_at),
	endsAt: event.ends_at ? new Date(event.ends_at) : undefined,
}]));
