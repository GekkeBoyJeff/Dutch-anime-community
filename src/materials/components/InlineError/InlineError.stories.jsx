import InlineError from './InlineError';

const meta = {
	title: 'Components/InlineError',
	component: InlineError,
};

export default meta;

export const Default = {
	args: {
		text: 'Ruilen en voorstellen zijn niet geladen. De aantallen kunnen te laag zijn.',
		onRetry: () => {},
	},
};
