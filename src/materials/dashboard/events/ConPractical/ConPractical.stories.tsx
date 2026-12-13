// Storybook stories for ConPractical: "Praktisch" of a con that is an edition of Dutch Comic Con, as its staff reads it
// without Cons, with the parts for the staff, the edition's files for the staff and who to ask (Default); as an event
// manager with Cons reads it, with every part, its tag and "Aanpassen in Cons" (WithCons); a convention without any part
// for the staff (Empty); and the tab when loading fails (Failed). Mock Service Worker answers the convention, its parts,
// the edition's documents and the names of who keeps the contact and who changed a part last.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { CONS_PEOPLE, CONVENTIONS } from '@/materials/dashboard/cons/ConsPage/ConsPage.stories';
import { DOCUMENTS, PRACTICAL_PARTS } from '@/materials/dashboard/cons/ConventionPage/ConventionPage.stories';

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

// What the tab asks as Cons sees it: every part of Praktisch. EventPage answers its con's "Praktisch" with these.
export const EDITION_PRACTICAL_ANSWERS = [
	http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json(PRACTICAL_PARTS)),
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
		// Without Cons, RLS gives only the parts for the staff.
		msw: [
			http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json(PRACTICAL_PARTS.filter((part) => part.is_for_staff))),
			...SHARED_ANSWERS,
		],
		docs: {
			description: {
				component: '"Praktisch" of a con under Evenementen: its convention\'s Praktisch as the viewer may read it, with when it was changed last. Without Cons the staff and the event team read the parts for the staff, the edition\'s files for the staff and who at DAC to ask about the con; with Cons every part shows with its tag, and with edit access the way to change it in Cons. It loads itself, beside the con.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		eventId: 12,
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
	parameters: {
		msw: EDITION_PRACTICAL_ANSWERS,
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json([])),
			...SHARED_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
