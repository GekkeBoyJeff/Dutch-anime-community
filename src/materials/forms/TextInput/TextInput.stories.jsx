import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextInput from './TextInput';

const meta: Meta<typeof TextInput> = {
	title: 'Forms/TextInput',
	component: TextInput,
	args: {
		'aria-label': 'Weergavenaam',
		defaultValue: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof TextInput>;

export const Default: Story = {};

export const Small: Story = {
	args: {
		'aria-label': 'Naam',
		size: 'small',
		defaultValue: 'Samen naar de bios',
	},
};

export const DateValue: Story = {
	name: 'Date',
	args: {
		'aria-label': 'Datum',
		type: 'date',
		icon: 'calendar',
		defaultValue: '2026-12-20',
	},
};

export const Plain: Story = {
	args: {
		'aria-label': 'Naam van pagina 1',
		variant: 'plain',
		size: 'compact',
		placeholder: 'Naam',
		defaultValue: 'Over jou',
	},
};
