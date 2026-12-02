// Storybook stories for the SupporterNames block. Default shows the editor's startProps with example names in place of
// what loadSupporters reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SupporterNames from './SupporterNames';
import { supporterNamesEditor } from './SupporterNames.editor';

const meta: Meta<typeof SupporterNames> = {
	title: 'ContentBlocks/Beeld/SupporterNames',
	component: SupporterNames,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The thank-you section: the names of everyone who gave or helped and chose to show their name, in lines under one big word, with the legend and a note under it.',
			},
		},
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
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
		],
		anonymousCount: 7,
	},
};

export default meta;

type Story = StoryObj<typeof SupporterNames>;

export const Default: Story = {
	args: supporterNamesEditor.startProps,
};
