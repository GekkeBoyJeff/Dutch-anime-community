import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ContactForm from './ContactForm';
import { contactFormEditor } from './ContactForm.editor';

const meta: Meta<typeof ContactForm> = {
	title: 'ContentBlocks/Formulieren/ContactForm',
	component: ContactForm,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof ContactForm>;

export const Default: Story = {
	args: contactFormEditor.startProps,
};
