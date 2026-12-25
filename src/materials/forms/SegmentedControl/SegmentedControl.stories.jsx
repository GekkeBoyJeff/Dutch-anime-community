import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SegmentedControl from './SegmentedControl';

const meta: Meta<typeof SegmentedControl> = {
	title: 'Forms/SegmentedControl',
	component: SegmentedControl,
	args: {
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SegmentedControl>;

export const Default: Story = {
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

export const Pills: Story = {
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

export const Tabs: Story = {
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

export const Days: Story = {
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

export const Compact: Story = {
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

export const Tiers: Story = {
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
export const Large: Story = {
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
