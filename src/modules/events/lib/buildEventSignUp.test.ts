import { describe, expect, it } from 'vitest';

import type { EventSignUpFacts } from '@/modules/events/data/siteEvents';
import type { WhoGoes } from '@/modules/events/data/whoGoes';

import { buildEventSignUp } from './buildEventSignUp';

const MEETUP: EventSignUpFacts = {
	kind: 'meetup',
	name: 'Spelletjesmiddag',
	place: 'Spellenhuis, Den Haag',
	startTime: '13:00',
	price: 'Gratis',
	needsConTicket: false,
	signupLimit: 30,
	manageUrl: '/dashboard/evenementen/evenement/?id=4',
};

const LIVE: WhoGoes = {
	going: 16,
	placesLeft: 14,
	waiting: 0,
	hasWaitlist: true,
	startsAt: new Date('2099-01-17T12:00:00Z'),
	faces: [
		{ name: 'Noor' },
		{ name: 'Daan' },
	],
};

describe('buildEventSignUp', () => {
	it('shows the places the host set until the browser knows more', () => {
		const signUp = buildEventSignUp(MEETUP);

		expect(signUp.ticket.title).toBe('Gratis · 30 plekken');
		expect(signUp.ticket.tone).toBeUndefined();
		expect(signUp.placeNote).toBe('Het adres zie je als je je hebt aangemeld');
		expect(signUp.going).toBeUndefined();
	});

	it('shows few places left in gold, with who goes', () => {
		const signUp = buildEventSignUp(MEETUP, {
			...LIVE,
			placesLeft: 8,
		});

		expect(signUp.ticket.title).toBe('Gratis · nog 8 plekken');
		expect(signUp.ticket.tone).toBe('gold');
		expect(signUp.ticket.line?.places).toBe('Nog 8 plekken');
		expect(signUp.ticket.line?.value).toBe('16 gaan er al');
		expect(signUp.going?.value).toBe('Noor, Daan en 14 anderen gaan');
	});

	it('counts the waiting list once it is full', () => {
		const signUp = buildEventSignUp(MEETUP, {
			...LIVE,
			placesLeft: 0,
			waiting: 3,
		});

		expect(signUp.ticket.title).toBe('Vol · 3 op de wachtlijst');
		expect(signUp.ticket.action?.value).toBe('Op de wachtlijst');
	});

	it('offers nothing to press when it is full without a waiting list', () => {
		const signUp = buildEventSignUp(MEETUP, {
			...LIVE,
			placesLeft: 0,
			hasWaitlist: false,
		});

		expect(signUp.ticket.title).toBe('Vol');
		expect(signUp.ticket.action).toBeUndefined();
	});

	it('shows the address to who goes, under the place too', () => {
		const signUp = buildEventSignUp(MEETUP, {
			...LIVE,
			ownStatus: 'signed_up',
		}, 'Prinsegracht 12, Den Haag');

		expect(signUp.ticket.title).toBe('Je gaat');
		expect(signUp.ticket.note).toBe('Het adres: Prinsegracht 12, Den Haag.');
		expect(signUp.ticket.action?.value).toBe('In je agenda');
		expect(signUp.placeNote).toBe('Prinsegracht 12, Den Haag');
	});

	it('tells someone on the waiting list where they stand, even when it is full', () => {
		const signUp = buildEventSignUp(MEETUP, {
			...LIVE,
			placesLeft: 0,
			waiting: 3,
			ownStatus: 'waitlist',
		});

		expect(signUp.ticket.title).toBe('Je staat op de wachtlijst');
		expect(signUp.ticket.action).toBeUndefined();
	});

	it('links a con that needs its own ticket to its ticket shop', () => {
		const signUp = buildEventSignUp({
			...MEETUP,
			kind: 'con',
			name: 'Heroes Made in Asia',
			needsConTicket: true,
			ticketUrl: 'https://tickets.example/hmia',
		});

		expect(signUp.ticket.title).toBe('Eigen conticket nodig');
		expect(signUp.ticket.link).toEqual({
			value: 'Kaartjes bij Heroes Made in Asia',
			url: 'https://tickets.example/hmia',
		});
		expect(signUp.ticket.action?.value).toBe('Ik ben er ook');
	});

	it('names the ticket shop of a con without a link, and no shop for a free con', () => {
		const withoutShop = buildEventSignUp({
			...MEETUP,
			kind: 'con',
			name: 'Dutch Comic Con',
			needsConTicket: true,
		});
		const free = buildEventSignUp({
			...MEETUP,
			kind: 'con',
			name: 'IsekaiCon',
		});

		expect(withoutShop.ticket.link).toEqual({ value: 'Kaartjes bij Dutch Comic Con' });
		expect(free.ticket.title).toBe('Gratis');
		expect(free.ticket.link).toBeUndefined();
	});

	it('has no sign-up for an online evening', () => {
		const signUp = buildEventSignUp({
			...MEETUP,
			kind: 'online',
			place: '#cinema',
			startTime: '20:00',
		}, LIVE);

		expect(signUp.ticket.title).toBe('Gratis, zonder aanmelden');
		expect(signUp.ticket.note).toBe('Om 20:00 in #cinema. Schuif gewoon aan.');
		expect(signUp.going).toBeUndefined();
	});
});
