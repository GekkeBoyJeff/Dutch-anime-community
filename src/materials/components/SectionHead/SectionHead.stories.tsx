import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SectionHead from './SectionHead';

const meta: Meta<typeof SectionHead> = {
	title: 'Components/SectionHead',
	component: SectionHead,
	parameters: {
		docs: {
			description: {
				component: 'The head a section opens with: the word from the menu, a title of one sentence and an intro, under each other in one column. A link, or the one button of a page head (try `action` in the controls), sits under the intro. It takes the width it is given, up to a readable line, so beside its content it fills a narrow column.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SectionHead>;

export const Default: Story = {
	args: {
		label: 'Nieuws',
		title: 'Wat er speelt.',
		intro: 'Van DAC en van de cons en groepen waarmee we samenwerken.',
		link: {
			value: 'Al het nieuws',
			url: '/nieuws/',
		},
	},
};
