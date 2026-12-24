import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DateTile from './DateTile';

const meta: Meta<typeof DateTile> = {
	title: 'Basics/DateTile',
	component: DateTile,
};

export default meta;

type Story = StoryObj<typeof DateTile>;

export const Default: Story = {
	args: {
		day: '21',
		month: 'nov',
	},
};

export const WithWeekday: Story = {
	args: {
		day: '21',
		month: 'nov',
		weekday: 'za',
	},
};

export const MonthFirst: Story = {
	args: {
		day: '17',
		month: 'jan',
		isMonthFirst: true,
	},
};
