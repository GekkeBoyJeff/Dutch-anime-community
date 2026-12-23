import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextInput from './TextInput';

const meta: Meta<typeof TextInput> = {
	title: 'Forms/TextInput',
	component: TextInput,
	parameters: {
		docs: {
			description: {
				component:
					'A one-line text box, 52 high on the site and 46 in the dashboard. Inside a Field it gets its label, hint and error. A date or time field opens the browser\'s calendar or clock when it is clicked, and can still be typed in. As `plain` it is text typed in place, such as the name of a page: no box and no line until the pointer is on it or it has the focus.',
			},
		},
	},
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
