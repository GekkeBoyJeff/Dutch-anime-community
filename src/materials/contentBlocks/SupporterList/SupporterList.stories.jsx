import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SupporterList from './SupporterList';
import { supporterListEditor } from './SupporterList.editor';

const meta: Meta<typeof SupporterList> = {
	title: 'ContentBlocks/Lijsten/SupporterList',
	component: SupporterList,
	parameters: {
		layout: 'fullscreen',
	},
	args: {
		items: [
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'donor',
			},
			{
				name: 'Name Surname',
				kind: 'donor',
			},
			{
				name: 'Name Surname',
				kind: 'donor',
			},
			{
				name: 'Name Surname',
				kind: 'donor',
			},
		],
		anonymousCount: 7,
	},
};

export default meta;

type Story = StoryObj<typeof SupporterList>;

export const Default: Story = {
	args: supporterListEditor.startProps,
};
