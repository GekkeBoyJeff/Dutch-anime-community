import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardGrid from './CardGrid';
import { cardGridEditor } from './CardGrid.editor';

const meta: Meta<typeof CardGrid> = {
	title: 'ContentBlocks/Kaarten/CardGrid',
	component: CardGrid,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof CardGrid>;

export const Default: Story = {
	args: cardGridEditor.startProps,
};

export const Numbered: Story = {
	args: {
		heading: {
			label: 'Melden',
			title: 'Iets gezien wat niet klopt?',
			intro: 'Meld het, ook als je twijfelt. Liever een melding te veel dan te weinig.',
		},
		columns: 3,
		isNumbered: true,
		items: [
			{
				title: 'Meld het in #melden',
				text: 'Of maak een ticket in #contact-staff. Je mag het ook op de stand tegen iemand van het team zeggen.',
				action: {
					value: 'Naar #melden',
					url: 'https://discord.gg/dutchanimecommunity',
					target: '_blank',
					icon: 'arrow-up-right',
				},
			},
			{
				title: 'Een yakuza kijkt ernaar',
				text: 'Meestal dezelfde dag. Alleen het moderatieteam ziet je melding.',
			},
			{
				title: 'Je hoort wat er is gedaan',
				text: 'Niet altijd alle details, wel of het is opgelost.',
			},
		],
	},
};

export const TwoColumns: Story = {
	args: {
		heading: {
			label: 'Commands',
			title: 'Wat je me kunt vragen.',
			intro: 'Typ ze in een kanaal op Discord. Supporters met Kyoudai krijgen er een eigen command bij.',
		},
		columns: 2,
		items: [
			{
				code: '/kaart',
				title: 'Laat je ledenkaart zien',
				text: 'Met je naam, je rol en hoe vaak je bij de stand was.',
			},
			{
				code: '/agenda',
				title: 'Wat er deze week is',
				text: 'De watchparty, de gamenight en de volgende meetup.',
			},
			{
				code: '/knuffel',
				title: 'Een knuffel van Amelia',
				text: 'Voor als je dag wel wat liever mag.',
			},
		],
	},
};
