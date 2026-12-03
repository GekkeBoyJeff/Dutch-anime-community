import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SectionHead from './SectionHead';

const meta: Meta<typeof SectionHead> = {
	title: 'Components/SectionHead',
	component: SectionHead,
	parameters: {
		docs: {
			description: {
				component: 'The head a section opens with: the word from the menu, a title of one sentence and an intro, under each other in one column. A link, or the one button of a page head, sits under the intro. Stacked fills a narrow column beside its content, with the intro in body size. Beside fills a column beside its content on a desktop, with the intro as large as in the default head, and is the default head on a tablet and a phone.',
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

export const WithAction: Story = {
	args: {
		label: 'Word lid',
		title: 'Doe mee met DAC.',
		intro: 'Watchparty’s en gamenights op Discord, meetups door het hele land en samen naar de cons. Je hebt alleen een Discord-account nodig.',
		action: {
			value: 'Naar de Discord-server',
			url: 'https://discord.gg/',
			icon: 'arrow-up-right',
		},
		level: 1,
	},
};

export const Stacked: Story = {
	args: {
		label: 'Vragen',
		title: 'Voor het eerst?',
		intro: 'Staat je vraag er niet bij? Stel hem in #help op Discord, dan antwoordt iemand van het team.',
		link: {
			value: 'Naar #help op Discord',
			url: 'https://discord.gg/',
		},
		layout: 'stacked',
	},
};

export const Beside: Story = {
	args: {
		label: 'Agenda',
		title: 'Dit gaat er gebeuren.',
		intro: 'Online elke week, en een paar keer per maand in het echt. Kies wat je leuk vindt.',
		link: {
			value: 'Hele agenda',
			url: '/agenda/',
		},
		layout: 'beside',
	},
};
