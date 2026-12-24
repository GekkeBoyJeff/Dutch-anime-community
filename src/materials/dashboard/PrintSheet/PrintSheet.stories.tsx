import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PrintSheet from './PrintSheet';

const meta: Meta<typeof PrintSheet> = {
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

type Story = StoryObj<typeof PrintSheet>;

export const Default: Story = {
	args: {
		children: 'Jaaroverzicht 2026 · Dutch Anime Community',
	},
};
