import { fn } from 'storybook/test';

import SegmentedControl from './SegmentedControl';

const meta = {
	title: 'Forms/SegmentedControl',
	component: SegmentedControl,
	args: {
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {
	args: {
		ariaLabel: 'Welke leden',
		value: 'all',
		items: [
			{
				value: 'all',
				label: 'Alles',
				count: 6,
			},
			{
				value: 'staff',
				label: 'Staff',
				count: 1,
			},
			{
				value: 'warned',
				label: 'Met warn',
				count: 1,
			},
		],
	},
};

export const Pills = {
	args: {
		ariaLabel: 'Welke leden',
		value: 'all',
		variant: 'pills',
		items: [
			{
				value: 'all',
				label: 'Alles',
				count: 6,
			},
			{
				value: 'staff',
				label: 'Staff',
				count: 2,
			},
			{
				value: 'warned',
				label: 'Met warn',
				count: 0,
			},
		],
	},
};

export const Tabs = {
	args: {
		ariaLabel: 'Welke afsluiting',
		value: 'everyone',
		variant: 'tabs',
		items: [
			{
				value: 'everyone',
				label: 'Voor iedereen',
			},
			{
				value: 'own',
				label: 'Alleen jij',
			},
		],
	},
};

export const Days = {
	args: {
		ariaLabel: 'Dag',
		value: 'Zondag',
		items: [
			{
				value: 'Zaterdag',
				label: 'Zaterdag',
			},
			{
				value: 'Zondag',
				label: 'Zondag',
			},
		],
	},
};

export const Compact = {
	args: {
		ariaLabel: 'Soort',
		value: 'quote',
		size: 'compact',
		items: [
			{
				value: 'quote',
				label: 'Citaat',
			},
			{
				value: 'large',
				label: 'Groot citaat',
			},
			{
				value: 'photo',
				label: 'Foto',
			},
			{
				value: 'invite',
				label: 'Uitnodiging',
			},
		],
	},
};

export const Tiers = {
	args: {
		ariaLabel: 'Niveau',
		value: 'kaikei',
		items: [
			{
				value: 'shatei',
				label: 'Shatei',
				sub: '€ 5,00',
			},
			{
				value: 'kaikei',
				label: 'Kaikei',
				sub: '€ 7,50',
			},
			{
				value: 'kyoudai',
				label: 'Kyoudai',
				sub: '€ 12,50',
			},
		],
	},
};

// The one choice of a page of the site.
export const Large = {
	args: {
		size: 'large',
		ariaLabel: 'Kies een bedrag',
		value: 'kaikei',
		items: [
			{
				value: 'shatei',
				label: '€5',
				sub: 'Shatei',
			},
			{
				value: 'kaikei',
				label: '€7,50',
				sub: 'Kaikei',
			},
			{
				value: 'own',
				label: 'Eigen',
				sub: 'bedrag',
			},
		],
	},
};
