import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MemberCardFan from './MemberCardFan';
import { memberCardFanEditor } from './MemberCardFan.editor';

const meta: Meta<typeof MemberCardFan> = {
	title: 'ContentBlocks/Tekst/MemberCardFan',
	component: MemberCardFan,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof MemberCardFan>;

export const Default: Story = {
	args: memberCardFanEditor.startProps,
};
