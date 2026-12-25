import Content from '@/materials/basics/Content/Content';

import Card from './Card';

const meta = {
	title: 'Components/Card',
	component: Card,
	argTypes: {
		variant: {
			control: 'inline-radio',
			options: [undefined, 'outline', 'filled', 'inset', 'plain'],
		},
	},
	args: {
		title: 'Je volgende evenement',
		link: {
			value: 'Agenda',
			url: '/dashboard/evenementen/',
		},
	},
	// What a card holds is JSX children, so the render puts one text inside; everything else comes from args.
	render: (args) => (
		<Card {...args}>
			<Content
				size="small"
				value="Wat de pagina in de kaart zet: een lijst, een formulier of een paar regels tekst."
			/>
		</Card>
	),
};

export default meta;

export const Default = {};

export const Outline = {
	args: {
		variant: 'outline',
		title: 'Programma',
		link: undefined,
		action: {
			value: 'Onderdeel toevoegen',
			icon: 'plus',
		},
	},
};

export const Filled = {
	args: {
		variant: 'filled',
		title: 'Dagen',
		link: undefined,
		action: {
			value: 'Aanpassen',
		},
	},
};

export const Inset = {
	args: {
		variant: 'inset',
		title: 'Badges',
		link: {
			value: 'Alles',
			url: '/dashboard/jij/badges/',
		},
	},
};

export const Plain = {
	args: {
		variant: 'plain',
		title: 'Mensen bij de con',
		link: undefined,
		action: {
			value: 'Contact toevoegen',
			icon: 'plus',
		},
	},
};

// In the dashboard's white panel, where the standard card draws no surface of its own.
export const InDashboardPanel = {
	parameters: {
		dashboardPanel: true,
	},
};
