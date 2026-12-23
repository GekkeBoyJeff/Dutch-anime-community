import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import IconFactList from './IconFactList';

const meta: Meta<typeof IconFactList> = {
	title: 'Components/IconFactList',
	component: IconFactList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A short list of facts, each a line with an icon before it and a grey line under it: under a post\'s photo when it was placed, the event and the partner; on an event\'s page the date and the place. A fact may link, with words before the link.',
			},
		},
	},
	args: {
		items: [
			{
				icon: 'calendar',
				value: 'Geplaatst op 12 november 2026',
				note: 'Bijgewerkt op 13 november om 10:15',
			},
			{
				icon: 'ticket',
				value: 'Dutch Comic Con winter',
				url: '/events/dutch-comic-con-winter/',
				note: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
			},
			{
				icon: 'users',
				lead: 'Samen met',
				value: 'Cosplay Collective',
				url: 'https://example.com',
				note: 'example.com',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof IconFactList>;

export const Default: Story = {};

// In a post's editor, before it is published: a grey box for the date the site fills in.
export const WithPlaceholder: Story = {
	args: {
		items: [
			{
				icon: 'calendar',
				value: 'Geplaatst op',
				placeholder: 'publicatiedatum',
			},
		],
	},
};
