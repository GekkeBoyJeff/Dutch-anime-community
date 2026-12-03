// Storybook stories for the QuestionChat block. Default shows the editor's startProps; the other stories show how the
// block holds up with fewer questions, a long one, no note and no picture on the edge.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuestionChat from './QuestionChat';
import { questionChatEditor } from './QuestionChat.editor';

const meta: Meta<typeof QuestionChat> = {
	title: 'ContentBlocks/Lijsten/QuestionChat',
	component: QuestionChat,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The questions new members ask, each answered by Amelia, the DAC bot, as a chat on Discord: beside the head on a desktop, under it on a tablet and a phone. Under the head a note on where to ask what is not answered; a picture of Amelia can peek over the top edge of the chat. On Paper (the colorset switch), the window is white and the messages paper.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuestionChat>;

export const Default: Story = {
	args: questionChatEditor.startProps,
};

export const TwoQuestions: Story = {
	args: {
		...questionChatEditor.startProps,
		items: [
			{
				name: 'Noor',
				time: '19:42',
				title: 'Kost het iets om lid te worden?',
				text: 'Nee, lid zijn is <strong>gratis</strong>. Wie wil, steunt DAC één keer, als het uitkomt.',
			},
			{
				name: 'Lotte',
				time: '19:47',
				title: 'Ik ken hier nog niemand. Is dat raar?',
				text: 'Nee, <strong>iedereen is welkom</strong>. Op een meetup vangt de host je op.',
			},
		],
	},
};

export const LongQuestion: Story = {
	args: {
		...questionChatEditor.startProps,
		items: [
			{
				name: 'Noor',
				time: '19:42',
				title: 'Kost het iets om lid te worden?',
				text: 'Nee, lid zijn is <strong>gratis</strong>. Wie wil, steunt DAC één keer, als het uitkomt.',
			},
			{
				name: 'Lotte',
				time: '19:47',
				title: 'Ik ben nog nooit naar een meetup of een con geweest en ik ken hier niemand. Kan ik gewoon langskomen?',
				text: 'Ja, <strong>iedereen is welkom</strong>. De meeste leden kwamen de eerste keer ook alleen. Op een meetup vangt de host je op, en op een con kun je altijd even langs bij de stand.',
			},
			{
				name: 'Sem',
				time: '19:51',
				title: 'En als iemand vervelend doet?',
				text: 'Dan meld je het. Het moet hier <strong>veilig</strong> zijn: acht huisregels, voor iedereen.',
			},
		],
	},
};

export const WithoutNote: Story = {
	args: {
		...questionChatEditor.startProps,
		note: undefined,
	},
};

export const WithoutAmeliaOnTheEdge: Story = {
	args: {
		...questionChatEditor.startProps,
		media: undefined,
	},
};
