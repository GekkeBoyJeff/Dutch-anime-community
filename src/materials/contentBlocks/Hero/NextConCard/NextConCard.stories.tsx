import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { NEXT_CON } from '@/materials/materialsStoryData';

import NextConCard from './NextConCard';

const meta: Meta<typeof NextConCard> = {
	title: 'Components/NextConCard',
	component: NextConCard,
	args: NEXT_CON,
};

export default meta;

type Story = StoryObj<typeof NextConCard>;

export const Default: Story = {};
