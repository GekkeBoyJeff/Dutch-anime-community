// Storybook stories for MemberNotesTab: the tab "Notities" of another member's dossier as the oyabun sees it, with the
// form for a new note, two notes and one that was removed under "Gearchiveerd" (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MemberNotesTab from './MemberNotesTab';

const meta: Meta<typeof MemberNotesTab> = {
	title: 'Dashboard/Members/MemberNotesTab',
	component: MemberNotesTab,
	parameters: {
		layout: 'padded',
		dashboard: true,
		docs: {
			description: {
				component: 'The tab "Notities" of a dossier: a new note on top, then every note, newest first, each with "Verwijderen". For a head yakuza, the oyabun and a web developer the notes others removed follow under "Gearchiveerd".',
			},
		},
	},
	args: {
		memberId: 3,
		items: [
			{
				id: 21,
				body: 'Reageert goed op een DM. Eerst rustig aanspreken voordat er een warn komt.',
				createdAt: '2026-11-12T10:30:00Z',
				writtenBy: 'Second',
				writerId: 2,
			},
			{
				id: 16,
				body: 'Wil graag helpen bij de stand op de volgende con; vroeg het in ticket-0388.',
				createdAt: '2026-09-18T14:10:00Z',
				writtenBy: 'Name Surname',
				writerId: 1,
			},
		],
		archivedItems: [
			{
				id: 18,
				body: 'Zelfde notitie als hierboven, per ongeluk twee keer opgeslagen.',
				createdAt: '2026-11-12T10:29:00Z',
				writtenBy: 'Second',
				writerId: 2,
				archivedAt: '2026-11-12T10:35:00Z',
				archivedBy: 'Second',
			},
		],
		canEdit: true,
	},
};

export default meta;

type Story = StoryObj<typeof MemberNotesTab>;

export const Default: Story = {};
