import AnnouncementPreview from './AnnouncementPreview';

const meta = {
	title: 'Dashboard/Notifications/AnnouncementPreview',
	component: AnnouncementPreview,
	parameters: {
		column: 5,
	},
	args: {
		title: 'Spelletjesmiddag in Utrecht',
		text: 'Zaterdag 9 januari houden we een spelletjesmiddag in Utrecht, van 13:00 tot 17:00. Neem gerust je eigen bordspel mee.',
		recipients: 'Yakuza, Hoofd yakuza en Penningmeester',
		url: '/agenda/spelletjesmiddag/',
	},
};

export default meta;

export const Default = {};
