import SplashScreen from './SplashScreen';

const meta = {
	title: 'Dashboard/SplashScreen',
	component: SplashScreen,
	parameters: {
		layout: 'fullscreen',
		installedApp: true,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		firstName: 'Name',
	},
};

export default meta;

export const Default = {};

export const SignedOut = {
	args: {
		firstName: undefined,
		isSignedOut: true,
	},
};
