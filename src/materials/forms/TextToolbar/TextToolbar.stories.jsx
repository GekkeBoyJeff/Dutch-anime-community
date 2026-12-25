import { fn } from 'storybook/test';

import TextToolbar from './TextToolbar';

const meta = {
	title: 'Forms/TextToolbar',
	component: TextToolbar,
	args: {
		isLinkOpen: false,
		onLinkOpenChange: fn(),
		onChange: fn(),
	},
};

export default meta;

export const Default = {};

export const WithItems = {
	args: {
		items: [
			{
				value: 'Tussenkop',
				position: 'start',
				onClick: fn(),
			},
			{
				value: 'Naam',
				icon: 'plus',
				onClick: fn(),
			},
		],
	},
};

export const Plain = {
	args: {
		variant: 'plain',
	},
};
