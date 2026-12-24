import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PhotoField from './PhotoField';

const meta: Meta<typeof PhotoField> = {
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

type Story = StoryObj<typeof PhotoField>;

export const Default: Story = {};

export const Empty: Story = {
	args: {
		media: undefined,
		name: 'Nog geen foto',
		text: undefined,
	},
};

export const Locked: Story = {
	args: {
		disabled: true,
	},
};
