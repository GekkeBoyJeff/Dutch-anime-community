import { fn } from 'storybook/test';

import Viewfinder from '@/materials/dashboard/Viewfinder/Viewfinder';

import CameraScreen from './CameraScreen';

const meta = {
	title: 'Dashboard/CameraScreen',
	component: CameraScreen,
	parameters: {
		layout: 'fullscreen',
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		title: 'Kaart scannen',
		onClose: fn(),
		tag: { value: 'Dutch Comic Con winter · 63 vandaag' },
		action: {
			icon: 'user-search',
			ariaLabel: 'Zoek op gebruikersnaam',
			onClick: fn(),
		},
	},
};

export default meta;

export const Default = {
	render: (args) => (
		<CameraScreen {...args}>
			<Viewfinder
				videoRef={{ current: null }}
				hint="Houd de QR-code van de kaart in het kader"
			/>
		</CameraScreen>
	),
};
