import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

// The panel "Beeldmaten" under every story; it registers itself.
import './ImageSizesPanel';

// The look of Storybook's own interface (sidebar, toolbar), not of the components.
addons.setConfig({
	theme: create({
		base: 'light',
		brandTitle: 'DAC components',
		brandTarget: '_self',
		appBorderRadius: 8,
		// Storybook's own fallback is the bare `monospace` keyword, which Chrome renders much smaller than the text around it.
		fontCode: "'SF Mono', SFMono-Regular, ui-monospace, Menlo, Consolas, monospace",
		colorPrimary: '#875f0d',
		colorSecondary: '#3b2938',
		appBg: '#f9f9f9',
	}),
});
