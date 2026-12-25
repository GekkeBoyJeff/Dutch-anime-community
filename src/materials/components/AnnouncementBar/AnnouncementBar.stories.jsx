import AnnouncementBar from './AnnouncementBar';

const meta = {
	title: 'Components/AnnouncementBar',
	component: AnnouncementBar,
	parameters: {
		layout: 'fullscreen',
	},
	args: {
		lead: 'Dutch Comic Con winter',
		text: '· kom langs bij stand 4.112',
		action: {
			value: 'Bekijk',
			url: '/evenementen',
		},
	},
};

export default meta;

export const Default = {};

export const WithoutLink = {
	args: {
		action: undefined,
	},
};

export const OnlyText = {
	args: {
		lead: undefined,
		text: 'De site is vanavond even traag door onderhoud.',
		action: undefined,
	},
};
