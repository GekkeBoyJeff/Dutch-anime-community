import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextArea from './TextArea';

const meta: Meta<typeof TextArea> = {
	title: 'Forms/TextArea',
	component: TextArea,
	parameters: {
		docs: {
			description: {
				component:
					'A text box for several lines, with the look of a TextInput. Inside a Field it gets its label, hint and error.',
			},
		},
	},
	args: {
		'aria-label': 'Je bericht',
		placeholder: 'Waar kunnen we je mee helpen?',
	},
};

export default meta;

type Story = StoryObj<typeof TextArea>;

export const Default: Story = {};

export const Small: Story = {
	args: {
		size: 'small',
		placeholder: undefined,
		defaultValue: 'Kun je een scherpere foto sturen? De bon is niet leesbaar.',
	},
};
