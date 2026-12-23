import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NextConCard from './NextConCard';

const meta: Meta<typeof NextConCard> = {
	title: 'Components/NextConCard',
	component: NextConCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The next con DAC goes to in one card: the date, the name, when and where, a few facts as tags from the desktop up, and the button. The head on a photo (Hero) shows it.',
			},
		},
	},
	args: {
		day: '21',
		month: 'nov',
		title: 'Volgende: Dutch Comic Con winter',
		sub: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
		tags: [
			'Fan Village, hal 7',
			'DAC Meet za 15:00',
		],
		action: {
			value: 'Ik ga ook',
			url: '/events/dutch-comic-con-winter/',
			icon: 'arrow-up-right',
		},
	},
};

export default meta;

type Story = StoryObj<typeof NextConCard>;

export const Default: Story = {};
