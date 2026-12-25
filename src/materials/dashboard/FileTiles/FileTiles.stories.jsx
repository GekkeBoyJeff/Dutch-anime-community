import { fn } from 'storybook/test';

import FileTiles from './FileTiles';

const meta = {
	title: 'Dashboard/FileTiles',
	component: FileTiles,
	args: {
		items: [
			{
				key: '1',
				name: 'factuur-F12-2027.pdf',
				sub: '96 kB · Openen',
				isPending: true,
				onOpen: fn(),
			},
			{
				key: '2',
				name: 'plattegrond-hal-7.pdf',
				sub: '1,2 MB · Openen',
				onOpen: fn(),
			},
		],
	},
};

export default meta;

export const Default = {};

export const Chosen = {
	args: {
		items: [
			{
				key: '1',
				name: 'plattegrond-hal-7.pdf',
				sub: '1,2 MB',
				onOpen: fn(),
				onRemove: fn(),
			},
		],
	},
};
