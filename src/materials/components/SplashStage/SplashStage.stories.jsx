import SplashStage from './SplashStage';

const meta = {
	title: 'Components/SplashStage',
	component: SplashStage,
	parameters: {
		// The scene fills what it stands in; here that is empty.
		stage: true,
	},
};

export default meta;

export const Default = {
	args: {
		greeting: 'Hoi Name!',
	},
};

export const Still = {};
