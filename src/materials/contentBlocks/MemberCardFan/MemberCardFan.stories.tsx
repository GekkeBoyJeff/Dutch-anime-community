// Storybook stories for the MemberCardFan block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MemberCardFan from './MemberCardFan';
import { memberCardFanEditor } from './MemberCardFan.editor';

const meta: Meta<typeof MemberCardFan> = {
	title: 'ContentBlocks/Tekst/MemberCardFan',
	component: MemberCardFan,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The section that tells a visitor every member gets their own card: the words and the buttons beside a fan of example cards on soft lines, under the words on a tablet and a phone. Paper on Home and Word lid.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MemberCardFan>;

export const Default: Story = {
	args: memberCardFanEditor.startProps,
};
