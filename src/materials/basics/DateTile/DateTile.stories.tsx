import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DateTile from './DateTile';

const meta: Meta<typeof DateTile> = {
	title: 'Basics/DateTile',
	component: DateTile,
	parameters: {
		docs: {
			description: {
				component: 'A date as a small block: at the start of a row in a list, optionally with the day of the week above it, or with the month on top beside the date on an event page.',
			},
		},
	},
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
