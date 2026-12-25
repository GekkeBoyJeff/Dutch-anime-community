import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CookieConsent, { CONSENT_STORAGE_KEY } from './CookieConsent';

const meta: Meta<typeof CookieConsent> = {
	title: 'Components/CookieConsent',
	component: CookieConsent,
	parameters: {
		layout: 'fullscreen',
	},
	// The bar hides once a choice is saved, so every story starts without one.
	beforeEach: () => {
		window.localStorage.removeItem(CONSENT_STORAGE_KEY);
	},
};

export default meta;

type Story = StoryObj<typeof CookieConsent>;

export const Default: Story = {
	args: {
		items: [
			{
				id: 'analytics',
				label: 'Analytics',
				text: 'Helps us understand which pages are popular.',
			},
			{
				id: 'marketing',
				label: 'Marketing',
				text: 'Lets us show relevant event promotions.',
			},
		],
	},
};

export const NoPreferences: Story = {
	...Default,
	args: { ...Default.args, items: [] },
	parameters: {
		docs: { description: { story: 'With no toggleable categories the bar offers a plain accept/reject choice and hides the preferences trigger.' } },
	},
};
