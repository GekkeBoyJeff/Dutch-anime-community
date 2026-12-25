import { fn } from 'storybook/test';

import PreviewBar from './PreviewBar';

const meta = {
	title: 'Dashboard/PreviewBar',
	component: PreviewBar,
	args: {
		text: 'Voorbeeld · nog niet live',
		actions: [
			{
				variant: 'outline',
				icon: 'arrow-left',
				value: 'Terug naar bewerken',
				onClick: fn(),
			},
			{
				value: 'Publiceren',
				onClick: fn(),
			},
		],
	},
};

export default meta;

export const Default = {};
