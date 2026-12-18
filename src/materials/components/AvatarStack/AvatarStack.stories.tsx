import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AvatarStack from './AvatarStack';

const meta: Meta<typeof AvatarStack> = {
	title: 'Components/AvatarStack',
	component: AvatarStack,
	parameters: {
		docs: {
			description: {
				component: 'Who else is going: a few overlapping faces and a sentence that names the first ones and counts the rest; with `moreCount`, how many more there are stands after the faces (WithMore).',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AvatarStack>;

export const Default: Story = {
	args: {
		items: [
			{
				src: '/media/demo-avatar.jpg',
			},
			{
			},
			{
				src: '/media/demo-avatar.jpg',
			},
			{
			},
			{
				src: '/media/demo-avatar.jpg',
			},
		],
		value: 'Name Surname, Name Surname en 22 anderen gaan',
	},
};

// With more people than faces: how many more stand after the faces, as in the question before taking access away.
export const WithMore: Story = {
	args: {
		items: [
			{
				src: '/media/demo-avatar.jpg',
			},
			{
			},
			{
				src: '/media/demo-avatar.jpg',
			},
		],
		moreCount: 20,
		value: '23 mensen zien Evenementen niet meer',
	},
};
