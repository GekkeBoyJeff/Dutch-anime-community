import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AmountPicker from './AmountPicker';

const meta: Meta<typeof AmountPicker> = {
	title: 'Components/AmountPicker',
	component: AmountPicker,
	parameters: {
		docs: {
			description: {
				component: 'Choosing how much to give to DAC, once, on Ko-fi: three amounts that each give a supporter tier, or an amount of your own. Always a white card, beside the member card that shows the edge of the chosen tier.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AmountPicker>;

export const Default: Story = {
	args: {
		title: 'Kies een bedrag',
		items: [
			{
				tier: 'shatei',
				name: 'Shatei',
				amount: 5,
				benefits: [
					'Een zilveren rand op je kaart',
					'Je naam op de Thank you-pagina, als je wilt',
					'Je helpt de stand, meetups en de server',
				],
			},
			{
				tier: 'kaikei',
				name: 'Kaikei',
				amount: 7.5,
				benefits: [
					'Een gouden rand en glans op je kaart',
					'Je naam op de Thank you-pagina, als je wilt',
					'Je helpt de stand, meetups en de server',
				],
			},
			{
				tier: 'kyoudai',
				name: 'Kyoudai',
				amount: 12.5,
				benefits: [
					'Een opalen rand op je kaart',
					'Een eigen command, dat Amelia uitvoert',
					'Je naam op de Thank you-pagina, als je wilt',
					'Je helpt de stand, meetups en de server',
				],
			},
		],
		ownBenefits: [
			'Je naam op de Thank you-pagina, als je wilt',
			'Je helpt de stand, meetups en de server',
		],
		minimumLabel: 'vanaf €1',
		url: 'https://ko-fi.com/dutchanimecommunity',
		note: 'Je rondt het af op Ko-fi. Je naam en tier zetten we daarna zelf op je kaart.',
		footnote: 'Eenmalig. Geen abonnement, je zit nergens aan vast.',
	},
};
