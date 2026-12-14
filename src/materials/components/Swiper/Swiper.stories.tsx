import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteCard from '@/materials/components/QuoteCard/QuoteCard';

import Swiper from './Swiper';

const meta: Meta<typeof Swiper> = {
	title: 'Components/Swiper',
	component: Swiper,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component:
					'A row of slides you swipe, drag or step through one at a time, with a dash per slide and two round buttons under it (Default). Each child is one slide. With a `title` it opens with a head: the title, a `link` beside it and, from the laptop width, the two buttons beside the link, while only the dashes stay under the row below that width (WithHead). The consumer sets how wide a slide is with `--swiper-slide-size`, how far the row runs past its right edge with `--swiper-bleed`, how faint the slides beside the current one are with `--swiper-off-opacity`, and the dashes with `--swiper-dash-length`, `--swiper-dash-active-length`, `--swiper-dash-thickness` and `--swiper-dashes-align` (as thick as they are long, they are dots).',
			},
		},
	},
	args: {
		ariaLabel: 'Verhalen van leden',
	},
	// The slides are JSX children, so the render puts three quote cards inside; everything else comes from args.
	render: (args) => (
		<Swiper {...args}>
			<QuoteCard
				quote="Mijn eerste con in m’n eentje, en toch stond ik op de groepsfoto."
				member={{
					name: 'Name Surname',
					detail: 'Lid sinds 2019 · 12 keer bij de stand',
				}}
			/>
			<QuoteCard
				quote="Op de stand kun je even zitten als het te druk wordt, en er is altijd iemand om mee rond te lopen."
				member={{
					name: 'Name Surname',
					detail: 'Lid sinds 2020 · 18 keer bij de stand',
				}}
			/>
			<QuoteCard
				quote="De quiz op zondag is mijn favoriete uur van de hele con. We hebben nog nooit gewonnen."
				member={{
					name: 'Name Surname',
					detail: 'Lid sinds 2024 · 2 keer bij de stand',
				}}
			/>
		</Swiper>
	),
};

export default meta;

type Story = StoryObj<typeof Swiper>;

export const Default: Story = {};

export const WithHead: Story = {
	args: {
		ariaLabel: undefined,
		title: 'Verhalen van leden',
		link: {
			value: 'Alles',
			url: '/verhalen/',
		},
	},
};
