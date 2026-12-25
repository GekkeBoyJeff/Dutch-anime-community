import { fn } from 'storybook/test';

import PrintSheet from './PrintSheet';

const meta = {
	title: 'Dashboard/PrintSheet',
	component: PrintSheet,
	args: {
		onDone: fn(),
	},
	// The sheet opens the browser's print dialog as soon as it shows, so it stays off the docs page, where every story
	// would show at once.
	tags: ['!autodocs'],
};

export default meta;

export const Default = {
	args: {
		children: 'Jaaroverzicht 2026 · Dutch Anime Community',
	},
};
