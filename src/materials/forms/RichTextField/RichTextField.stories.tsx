import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import RichTextField from './RichTextField';

const meta: Meta<typeof RichTextField> = {
	title: 'Forms/RichTextField',
	component: RichTextField,
	args: {
		value: '<p>Groetjes,<br>{name}<br><strong>Dutch Anime Community</strong><br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
		ariaLabel: 'Afsluiting',
		tokens: [
			{
				value: 'Naam',
				text: '{name}',
			},
		],
		media: {
			variant: 'plain',
			src: '/media/mail-banner.png',
			alt: 'Dutch Anime Community',
			size: 349,
			ratio: '3by1',
			mode: 'fit',
			caption: 'Staat altijd onder elke afsluiting en kan niet weg',
		},
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RichTextField>;

export const Default: Story = {};

export const Plain: Story = {
	args: {
		value: '',
		ariaLabel: 'Antwoord aan naam@example.com',
		placeholder: 'Schrijf een antwoord aan Name',
		tokens: [],
		variant: 'plain',
		media: undefined,
	},
};
