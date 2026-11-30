// Storybook stories for the ContactForm block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ContactForm from './ContactForm';
import { contactFormEditor } from './ContactForm.editor';

const meta: Meta<typeof ContactForm> = {
	title: 'ContentBlocks/Formulieren/ContactForm',
	component: ContactForm,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The contact form: a head, the form that sends a message to the Oyabun under Berichten, and the other ways to reach DAC beside it. The head of Contact, and again at the bottom of Voor cons en partners.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ContactForm>;

export const Default: Story = {
	args: contactFormEditor.startProps,
};
