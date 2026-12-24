import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MessageList from './MessageList';

const meta: Meta<typeof MessageList> = {
	title: 'Dashboard/MessageList',
	component: MessageList,
	parameters: {
		column: 4,
	},
};

export default meta;

type Story = StoryObj<typeof MessageList>;

export const Default: Story = {
	args: {
		pageUrl: '/dashboard/berichten/',
		selectedId: 2,
		items: [
			{
				id: 1,
				sender: 'Name Surname',
				at: '2026-11-24T10:42:00+01:00',
				title: 'Ik wil graag helpen op de stand',
				preview: 'Hoi! Ik ben op beide dagen van Dutch Comic Con en help graag mee met opbouwen.',
				isNew: true,
			},
			{
				id: 2,
				sender: 'Jaarbeurs Utrecht',
				at: '2026-11-21T16:05:00+01:00',
				title: 'Standplaats Dutch Comic Con winter',
				mailbox: 'cons@',
				preview: 'Dank je, dan zien we jullie op vrijdag om 14:00.',
				previewAuthor: 'Jij',
				isNew: false,
			},
			{
				id: 3,
				sender: 'Name Surname',
				at: '2026-11-17T09:30:00+01:00',
				title: 'Vraag over het lidmaatschap',
				tag: {
					value: 'Archief',
				},
				preview: '',
				isNew: false,
			},
		],
	},
};
