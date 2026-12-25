import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import InlineError from './InlineError';

const meta: Meta<typeof InlineError> = {
	title: 'Components/InlineError',
	component: InlineError,
};

export default meta;

type Story = StoryObj<typeof InlineError>;

export const Default: Story = {
	args: {
		text: 'Ruilen en voorstellen zijn niet geladen. De aantallen kunnen te laag zijn.',
		onRetry: () => {},
	},
};
