import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteCard from '@/materials/contentBlocks/QuoteSwiper/QuoteCard/QuoteCard';

import Swiper from './Swiper';

const meta: Meta<typeof Swiper> = {
	title: 'Components/Swiper',
	component: Swiper,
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
