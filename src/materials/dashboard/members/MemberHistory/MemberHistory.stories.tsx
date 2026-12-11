// Storybook stories for MemberHistory: the card "Geschiedenis" of a dossier with every kind of entry, newest first: a
// note, a link, a yellow warn that counts (with "Intrekken"), a ticket, a revoked red warn, a lifted ban and when they
// joined (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MemberHistory from './MemberHistory';

const meta: Meta<typeof MemberHistory> = {
	title: 'Dashboard/Members/MemberHistory',
	component: MemberHistory,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Everything that happened to a member as one timeline, newest first, with a filter for "Alles", "Warns" and "Notities". A warn that counts gets "Intrekken" and a note "Verwijderen", for those who may edit Leden; a warn or ban that no longer counts shows quieter. The tab "Notities" shows the same card with only the notes, without the filter.',
			},
		},
	},
	args: {
		items: [
			{
				key: 'note-21',
				kind: 'note',
				at: '2026-11-12T10:30:00Z',
				title: 'Notitie',
				meta: 'Second · 12 november 2026',
				quote: 'Reageert goed op een DM. Eerst rustig aanspreken voordat er een warn komt.',
				onRemove: fn(),
			},
			{
				key: 'link-5',
				kind: 'link',
				at: '2026-11-10T22:00:00Z',
				title: 'Koppeling met Fourth Member · ruzie',
				meta: 'Name Surname · 10 november 2026 · ticket-0412',
				quote: 'Ruzie over spoilers in #anime-talk. Niet samen in een voice-kanaal zetten.',
			},
			{
				key: 'warn-12',
				kind: 'yellow',
				at: '2026-11-10T21:45:00Z',
				title: 'Gele warn · spoilers zonder spoilertag',
				meta: 'Name Surname · 10 november 2026 · ticket-0412',
				status: 'Telt tot 10 november 2027',
				onRevoke: fn(),
			},
			{
				key: 'ticket-412',
				kind: 'ticket',
				at: '2026-11-10T21:40:00Z',
				title: 'ticket-0412 · spoilers in #anime-talk',
				meta: 'Name Surname · 10 november 2026 · 6 berichten',
				url: '/dashboard/leden/tickets/ticket/?id=412',
			},
			{
				key: 'warn-7',
				kind: 'red',
				at: '2026-04-03T19:20:00Z',
				title: 'Rode warn · schelden in #algemeen',
				meta: 'Second · 3 april 2026',
				status: 'Ingetrokken: Het was een ander lid',
				isQuiet: true,
			},
			{
				key: 'ban-2',
				kind: 'ban',
				at: '2026-02-14T16:00:00Z',
				title: 'Ban · opgeheven',
				meta: 'Name Surname · 14 februari 2026',
				status: 'Opgeheven op 1 maart 2026',
				quote: 'Spam in meerdere kanalen',
				isQuiet: true,
			},
			{
				key: 'joined',
				kind: 'joined',
				at: '2023-01-20T12:00:00Z',
				title: 'Lid geworden',
				meta: 'Januari 2023',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof MemberHistory>;

export const Default: Story = {};
