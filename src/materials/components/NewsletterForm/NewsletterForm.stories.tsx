import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NewsletterForm from './NewsletterForm';

const meta: Meta<typeof NewsletterForm> = {
	title: 'Components/NewsletterForm',
	component: NewsletterForm,
	parameters: {
		docs: {
			description: {
				component:
					'A newsletter signup: an email field and a button. Without an `endpoint` a submit simply shows the success message.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NewsletterForm>;

export const Default: Story = {
	args: {
		submitLabel: 'Inschrijven',
		placeholder: 'jij@voorbeeld.nl',
		privacyText: 'We mailen alleen over events. Uitschrijven kan altijd.',
	},
};
