import { fn } from 'storybook/test';

import PhotoField from './PhotoField';

const meta = {
	title: 'Dashboard/PhotoField',
	component: PhotoField,
	parameters: {
		column: 5,
	},
	args: {
		media: { src: '/media/spelletjesmiddag.webp' },
		name: 'spelletjesmiddag.webp',
		text: 'Bovenaan de eventpagina en in de agenda',
		onReplace: fn(),
		onRemove: fn(),
	},
};

export default meta;

export const Default = {};

export const Empty = {
	args: {
		media: undefined,
		name: 'Nog geen foto',
		text: undefined,
	},
};

export const Locked = {
	args: {
		disabled: true,
	},
};
