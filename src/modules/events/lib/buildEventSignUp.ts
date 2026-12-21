// What: the sign-up of an event's page in every state, with who goes: places left (gold when few) and "Ik ga", full
// with the waiting list, your own place (going with the address, waiting, or a place offered), your own con ticket and
// "Ik ben er ook", or free online without signing up.
// Why: the build writes the page before anyone signs up, and the browser asks who goes again when it opens (useWhoGoes);
// both say it with the same words, from this one place.
// Use: buildEventSignUp(facts) at the build; buildEventSignUp(facts, live, address) in the browser.

import { formatPeople } from '@/lib/formatPeople';
import type { AvatarStackProps } from '@/materials/components/AvatarStack/AvatarStack';
import type { EventTicket } from '@/materials/contentBlocks/EventDetail/EventDetail';
import type { WhoGoes } from '@/modules/events/data/whoGoes';
import { formatFull } from '@/modules/events/lib/formatFull';
import { formatGoingSentence } from '@/modules/events/lib/formatGoingSentence';
import type { Enums } from '@/types/database.types';

// What the sign-up is made from: the event as the build reads it.
export type EventSignUpFacts = {
	// Online, meetup or con.
	kind: Enums<'event_kind'>;
	// The name, in a con's note: 'Kaartjes koop je bij Heroes Made in Asia.'
	name: string;
	// Where an online evening is: '#cinema'. Defaults to Discord.
	place?: string;
	// When it starts: '20:00'.
	startTime: string;
	// What it costs: 'Gratis', '€ 3,00 · aan de deur'.
	price: string;
	// Whether a con needs its own ticket, bought from the con.
	needsConTicket: boolean;
	// Where a con's own ticket is bought: the con's ticket shop. Defaults to none: the link to it then stands there
	// disabled.
	ticketUrl?: string;
	// The places the host set. Defaults to no limit.
	signupLimit?: number;
	// The event in the dashboard, where a member signs up, joins the waiting list, takes a place or cancels.
	manageUrl: string;
};

// The sign-up as the page shows it.
export type EventSignUp = {
	// The card, and the button with its line on a phone.
	ticket: EventTicket;
	// Who goes. Defaults to none.
	going?: AvatarStackProps;
	// The line under the place: where the address will be, or the address itself.
	placeNote?: string;
};

const DISCORD_URL = 'https://discord.gg/dutchanimecommunity';

// The sentence under the sign-up of a meetup.
const SIGN_UP_NOTE = 'Je meldt je aan met je Discord-account.';

// The line under a meetup's place until you go.
const ADDRESS_NOTE = 'Het adres zie je als je je hebt aangemeld';

// What a full event or a place on its waiting list says.
const WAITING_NOTE = 'Komt er een plek vrij, dan krijg je een bericht op Discord.';

// From this many places left down, the places show in gold.
const FEW_PLACES = 10;

// "16 gaan er al", or "Wees de eerste" when nobody goes yet.
const formatGoingLine = (going: number): string => {
	if (going === 0) {
		return 'Wees de eerste';
	}

	return `${going} ${going === 1 ? 'gaat' : 'gaan'} er al`;
};

// Where the member stands themselves: going, on the waiting list, or offered a freed place.
const buildOwnTicket = (status: Enums<'signup_status'>, facts: EventSignUpFacts, address?: string): EventTicket => {
	if (status === 'offered') {
		return {
			title: 'Er is een plek voor je',
			tone: 'gold',
			note: 'Neem hem voordat het aanbod verloopt.',
			action: {
				value: 'Neem de plek',
				url: facts.manageUrl,
				icon: 'arrow-right',
			},
			line: { value: 'Er is een plek voor je' },
		};
	}

	if (status === 'waitlist') {
		return {
			title: 'Je staat op de wachtlijst',
			note: WAITING_NOTE,
			link: {
				lead: 'Wil je er toch af?',
				value: 'Afmelden',
				url: facts.manageUrl,
			},
			line: { value: 'Je staat op de wachtlijst' },
		};
	}

	return {
		title: 'Je gaat',
		icon: 'check',
		note: address ? `Het adres: ${address}.` : undefined,
		action: {
			value: 'In je agenda',
			variant: 'outline',
			icon: 'calendar',
		},
		link: {
			lead: 'Kan je toch niet?',
			value: 'Afmelden',
			url: facts.manageUrl,
		},
		line: { value: 'Je gaat' },
	};
};

// A meetup: the places, or full with the waiting list.
const buildMeetupTicket = (facts: EventSignUpFacts, live?: WhoGoes): EventTicket => {
	if (live?.placesLeft === 0) {
		if (!live.hasWaitlist) {
			return {
				title: 'Vol',
				note: 'Er is geen wachtlijst.',
				line: { value: 'Vol' },
			};
		}

		return {
			title: formatFull(live.waiting),
			note: WAITING_NOTE,
			action: {
				value: 'Op de wachtlijst',
				variant: 'outline',
			},
			line: { value: live.waiting > 0 ? `Vol · ${formatPeople(live.waiting)} op de wachtlijst` : 'Vol' },
		};
	}

	// Until the browser knows the places left, the places the host set.
	let places = facts.signupLimit ? `${facts.signupLimit} plekken` : 'Iedereen is welkom';

	if (live?.placesLeft !== undefined) {
		places = live.placesLeft === 1 ? 'Nog 1 plek' : `Nog ${live.placesLeft} plekken`;
	}

	return {
		title: `${facts.price} · ${places.toLowerCase()}`,
		tone: live?.placesLeft !== undefined && live.placesLeft <= FEW_PLACES ? 'gold' : undefined,
		note: SIGN_UP_NOTE,
		action: {
			value: 'Ik ga',
			icon: 'arrow-right',
		},
		line: {
			places: live?.placesLeft === undefined ? undefined : places,
			value: live ? formatGoingLine(live.going) : places,
			note: SIGN_UP_NOTE,
		},
	};
};

// A con: your own con ticket with a link to the con's ticket shop, or free, and "Ik ben er ook" so the crew knows you
// come.
const buildConTicket = (facts: EventSignUpFacts, live?: WhoGoes): EventTicket => {
	const title = facts.needsConTicket ? 'Eigen conticket nodig' : 'Gratis';
	const note = facts.needsConTicket
		? `Kaartjes koop je bij ${facts.name}. Zeg hier dat je komt, dan zie je wie er nog meer is.`
		: 'Zeg hier dat je komt, dan zie je wie er nog meer is.';

	return {
		title,
		note,
		action: { value: 'Ik ben er ook' },
		link: facts.needsConTicket
			? {
				value: `Kaartjes bij ${facts.name}`,
				url: facts.ticketUrl,
			}
			: undefined,
		line: {
			value: live ? formatGoingLine(live.going) : title,
			note,
		},
	};
};

// An online evening: free and without signing up.
const buildOnlineTicket = (facts: EventSignUpFacts): EventTicket => {
	const where = `Om ${facts.startTime} in ${facts.place ?? 'Discord'}.`;

	return {
		title: 'Gratis, zonder aanmelden',
		note: `${where} Schuif gewoon aan.`,
		action: {
			value: 'Naar Discord',
			url: DISCORD_URL,
			icon: 'arrow-up-right',
		},
		line: { value: where },
	};
};

export const buildEventSignUp = (facts: EventSignUpFacts, live?: WhoGoes, address?: string): EventSignUp => {
	if (facts.kind === 'online') {
		return { ticket: buildOnlineTicket(facts) };
	}

	const placeNote = facts.kind === 'meetup' ? ADDRESS_NOTE : undefined;
	const going = live && live.going > 0
		? {
			items: live.faces,
			value: formatGoingSentence(live, {
				one: 'gaat',
				many: 'gaan',
			}),
		}
		: undefined;

	if (live?.ownStatus) {
		return {
			going,
			placeNote: live.ownStatus === 'signed_up' && address ? address : placeNote,
			ticket: buildOwnTicket(live.ownStatus, facts, address),
		};
	}

	return {
		going,
		placeNote,
		ticket: facts.kind === 'con' ? buildConTicket(facts, live) : buildMeetupTicket(facts, live),
	};
};
