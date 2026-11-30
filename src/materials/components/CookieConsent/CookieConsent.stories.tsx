import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CookieConsent from './CookieConsent';

const meta: Meta<typeof CookieConsent> = {
	title: 'Components/CookieConsent',
	component: CookieConsent,
	parameters: {
		layout: 'fullscreen',
		docs: { description: { component: 'A cookie bar: accept all, reject all, or open a panel to pick per category. The choice is saved in localStorage, so the bar stays hidden on later visits.' } },
	},
	// Each story render clears its own decision so the bar always shows in Storybook.
	decorators: [
		(Story, context) => {
			const key = `sb-cookie-consent-${context.name}`;
			if (typeof window !== 'undefined') {
				window.localStorage.removeItem(key);
			}
			return <Story args={{ ...context.args, storageKey: key }} />;
		},
	],
};

export default meta;

type Story = StoryObj<typeof CookieConsent>;

export const Default: Story = {
	args: {
		title: 'We use cookies',
		text: 'We use cookies to keep the site working and to understand how it is used. You choose what to allow.',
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
