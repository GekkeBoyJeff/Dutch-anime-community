import SupporterTier from './SupporterTier';

const meta = {
	title: 'Dashboard/Me/SupporterTier',
	component: SupporterTier,
	args: {
		support: {
			tier: 'kaikei',
			since: '2025-03-02',
			totalCents: 900,
			mayBeOnThankYouWall: true,
		},
	},
};

export default meta;

export const Default = {};

export const NoDonation = {
	args: {
		support: {
			totalCents: 0,
			mayBeOnThankYouWall: false,
		},
	},
};

export const Row = {
	args: {
		layout: 'row',
	},
};
