import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Moment from './Moment';

const meta: Meta<typeof Moment> = {
	title: 'Components/Moment',
	component: Moment,
	parameters: {
		docs: {
			description: {
				component:
					'One event at a point in time. Inside a Moment.List the dots join into a timeline, so the order and the gaps are easy to see.',
			},
		},
	},
	render: (args) => <Moment.List items={[args]} />,
};

export default meta;

type Story = StoryObj<typeof Moment>;

export const Default: Story = {
	args: {
		marker: '22 aug',
		dateTime: '2026-08-22',
		title: 'Abunai!',
		meta: 'Nijmegen · opbouw vanaf 08:00',
	},
};

export const Timeline: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Each state has its own shape: a past moment is a small filled dot, an upcoming one an open ring and the current one a dot in a halo. They read apart even without colour.',
			},
		},
	},
	render: () => (
		<Moment.List
			items={[
				{
					marker: '12 jul',
					dateTime: '2026-07-12',
					title: 'Animecon',
					meta: 'Den Haag',
					state: 'past',
				},
				{
					marker: 'vandaag',
					title: 'Inpakken stand',
					meta: '14:00–16:00 · magazijn',
					state: 'now',
				},
				{
					marker: '22 aug',
					dateTime: '2026-08-22',
					title: 'Abunai!',
					meta: 'Nijmegen · opbouw vanaf 08:00',
					state: 'upcoming',
				},
				{
					marker: '4 okt',
					dateTime: '2026-10-04',
					title: 'Dokomi NL',
					meta: 'Locatie nog onbekend',
					state: 'upcoming',
				},
			]}
		/>
	),
};

export const Tones: Story = {
	parameters: {
		docs: {
			description: {
				story: 'The tone recolours the dot without changing its shape, so the colour says what happened while the shape still says when.',
			},
		},
	},
	render: () => (
		<Moment.List
			items={[
				{
					marker: '09:12',
					title: 'Rol toegekend aan moderator',
					meta: 'door een beheerder',
					state: 'past',
					tone: 'positive',
					trailing: 'rechten',
				},
				{
					marker: '11:48',
					title: 'Inschrijving afgewezen',
					meta: 'dubbele aanmelding',
					state: 'past',
					tone: 'negative',
					trailing: 'aanmeldingen',
				},
				{
					marker: '13:05',
					title: 'Voorraad onder de drempel',
					meta: 'sleutelhangers · 8 over',
					state: 'now',
					tone: 'warning',
					trailing: 'inventaris',
				},
			]}
		/>
	),
};
