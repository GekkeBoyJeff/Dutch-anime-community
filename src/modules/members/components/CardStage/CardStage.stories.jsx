import CardStage from './CardStage';

const meta = {
	title: 'Components/CardStage',
	component: CardStage,
	args: {
		card: {
			rank: 'member',
			rankLabel: 'Lid',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 3,
			photoUrl: '/media/demo-avatar.jpg',
			size: 'm',
		},
	},
};

export default meta;

export const Default = {};

export const Moderator = {
	args: {
		card: {
			rank: 'head-yakuza',
			rankLabel: 'Hoofd yakuza',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Fullmetal Alchemist: Brotherhood',
			visits: 31,
			photoUrl: '/media/demo-avatar.jpg',
			size: 'm',
		},
	},
};
