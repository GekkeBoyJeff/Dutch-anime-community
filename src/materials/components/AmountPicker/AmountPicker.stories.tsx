import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AmountPicker from './AmountPicker';

const meta: Meta<typeof AmountPicker> = {
	title: 'Components/AmountPicker',
	component: AmountPicker,
	parameters: {
		docs: {
			description: {
				component: 'Choosing how much to give to DAC, once, on Ko-fi: the chosen amount large with its tier, which is also the field for an amount of your own (click it or choose "Eigen bedrag"). The page keeps the choice (value), so clicking here does not change a story; the amounts as chips; what you get, as tall as the longest list; the button with the amount in it. It stands on the white panel beside the member card that shows the edge of the chosen tier.',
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
		url: 'https://ko-fi.com/dutchanimecommunity',
		note: 'Je rondt het af op Ko-fi. Je naam en tier zetten we daarna zelf op je kaart. Eenmalig. Geen abonnement, je zit nergens aan vast.',
		value: {
			option: 'kaikei',
			ownAmount: '',
		},
	},
};

export const Shatei: Story = {
	args: {
		...Default.args,
		value: {
			option: 'shatei',
			ownAmount: '',
		},
	},
};

export const Kyoudai: Story = {
	args: {
		...Default.args,
		value: {
			option: 'kyoudai',
			ownAmount: '',
		},
	},
};

export const OwnAmountEmpty: Story = {
	args: {
		...Default.args,
		value: {
			option: 'own',
			ownAmount: '',
		},
	},
};

export const OwnAmountReachesKaikei: Story = {
	args: {
		...Default.args,
		value: {
			option: 'own',
			ownAmount: '8',
		},
	},
};

export const OwnAmountWithoutRim: Story = {
	args: {
		...Default.args,
		value: {
			option: 'own',
			ownAmount: '3',
		},
	},
};

export const BelowKoFiMinimum: Story = {
	args: {
		...Default.args,
		value: {
			option: 'own',
			ownAmount: '0,50',
		},
	},
};
