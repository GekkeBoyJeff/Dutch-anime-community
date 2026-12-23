// Storybook stories for ConPractical: "Informatie" of a con that is an edition of Dutch Comic Con, which hides one part
// of the convention, changes another and has one of its own, as its staff reads it with the edition's files and who to
// ask (Default); as an event manager with edit access to Cons reads it, with "Informatie aanpassen voor deze editie" and
// "Aanpassen in Cons" (WithCons); the edition's form (EditionForm); a convention without any part (Empty); and the tab
// when loading fails (Failed). Mock Service Worker answers the convention, its parts, the edition's own, its documents
// and the names of who keeps the contact and who changed a part last.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { expect } from 'storybook/test';

import { CONS_PEOPLE, CONVENTIONS } from '@/modules/cons/pages/ConsPage/ConsPage.stories';
import { DOCUMENTS, PRACTICAL_PARTS } from '@/modules/cons/pages/ConventionPage/ConventionPage.stories';

import ConPractical from './ConPractical';

// The ids in a filter such as event_id=in.(12), as the request names them.
const readListedIds = (request: Request, column: string): string[] => {
	const filter = new URL(request.url).searchParams.get(column) ?? '';

	return filter.replace(/^in\.\(|\)$/g, '').split(',');
};

// The convention (one object for .single()) and the edition's documents of the ids asked for, which the staff and Cons
// both get; the names of who keeps the contact and who changed a part.
const SHARED_ANSWERS = [
	http.get('*/rest/v1/conventions', () => HttpResponse.json(CONVENTIONS.find((convention) => convention.id === 1))),
	http.get('*/rest/v1/convention_documents', ({ request }) => {
		const eventIds = readListedIds(request, 'event_id');

		return HttpResponse.json(DOCUMENTS.filter((document) => eventIds.includes(String(document.event_id))));
	}),
	http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
];

// What this edition holds of its own: "Afspraken" hidden, "Parkeren en ov" changed for it, and a part of its own.
const EDITION_PARTS = [
	{
		id: 21,
		convention_part_id: 3,
		is_hidden: true,
		title: null,
		icon: null,
		facts: null,
		updated_at: '2026-12-05T10:00:00Z',
		updated_by: 2,
	},
	{
		id: 22,
		convention_part_id: 2,
		is_hidden: false,
		title: 'Parkeren en ov',
		icon: 'car',
		facts: [
			{
				label: 'Auto',
				value: 'Dit jaar P3; P1 is dicht',
			},
		],
		updated_at: '2026-12-05T10:00:00Z',
		updated_by: 2,
	},
	{
		id: 23,
		convention_part_id: null,
		is_hidden: false,
		title: 'Cosplaywedstrijd',
		icon: 'info',
		facts: [
			{
				label: '',
				value: 'Zaterdag om 14:00 op het hoofdpodium; de stand helpt met omkleden',
			},
		],
		updated_at: '2026-12-05T10:00:00Z',
		updated_by: 2,
	},
];

// What the tab asks: every part of Informatie and what the edition holds of its own. EventPage answers its con's
// "Informatie" with these.
export const EDITION_PRACTICAL_ANSWERS = [
	http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json(PRACTICAL_PARTS)),
	http.get('*/rest/v1/edition_practical_parts', () => HttpResponse.json(EDITION_PARTS)),
	...SHARED_ANSWERS,
];

const meta: Meta<typeof ConPractical> = {
	title: 'Dashboard/Events/ConPractical',
	component: ConPractical,
	// The answers are shared data, not a story: EventPage asks the same.
	excludeStories: ['EDITION_PRACTICAL_ANSWERS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: EDITION_PRACTICAL_ANSWERS,
		docs: {
			description: {
				component: '"Informatie" of a con under Evenementen: its convention\'s Informatie as this edition shows it (without the parts hidden for it, with those changed for it, and its own), with when it was changed last, then the edition\'s files for the staff and who at DAC to ask about the con, each a row in the same way. The event team changes what differs for this edition with "Informatie aanpassen voor deze editie"; with edit access to Cons, "Aanpassen in Cons" leads to the convention\'s own. It loads itself, beside the con.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		eventId: 12,
		eventName: 'Dutch Comic Con Zomer 2027',
		conventionId: 1,
		consAccess: 'none',
	},
};

export default meta;

type Story = StoryObj<typeof ConPractical>;

export const Default: Story = {};

export const WithCons: Story = {
	args: {
		consAccess: 'edit',
	},
};

// "Informatie aanpassen voor deze editie" opens the form: each part of the convention with "Tonen", read as the edition
// has it, the changed one with its fields and "Terug naar die van de con", and the edition's own part.
export const EditionForm: Story = {
	args: {
		consAccess: 'edit',
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Informatie aanpassen voor deze editie' }));
		await expect(await canvas.findByText('Terug naar die van de con')).toBeVisible();
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json([])),
			http.get('*/rest/v1/edition_practical_parts', () => HttpResponse.json([])),
			...SHARED_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
