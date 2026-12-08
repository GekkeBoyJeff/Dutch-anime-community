// Storybook stories for SiteFrame: the menu bar, one block in the white panel, and the footer.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';

import SiteFrame from './SiteFrame';

const meta: Meta<typeof SiteFrame> = {
	title: 'Structures/SiteFrame',
	component: SiteFrame,
	parameters: {
		layout: 'fullscreen',
		docs: {
			// In its own frame on the Docs page: the site's frame locks the scrolling of the page it stands in.
			story: {
				inline: false,
				iframeHeight: '480px',
			},
			description: {
				component: 'The frame around every public page: the menu bar on top, the page in a white panel, and the footer below it. The panel and the footer scroll under the menu bar. Without a menu bar and a footer it holds a single block, as in "Blok toevoegen".',
			},
		},
	},
	args: {
		navigation: {
			brand: {
				title: 'Dutch Anime Community',
				src: '/media/dac-logo-cutout.svg',
			},
			login: {
				value: 'Inloggen',
				url: '/login',
			},
		},
		footer: {
			brand: {
				title: 'Dutch Anime Community',
				src: '/media/dac-logo.svg',
			},
			about: 'De grootste anime community van Nederland. Gemaakt door vrijwilligers, sinds 2019.',
		},
	},
};

export default meta;

type Story = StoryObj<typeof SiteFrame>;

// SiteFrame holds the page's blocks, which are JSX, so this one story puts a block in with a render.
export const Default: Story = {
	render: (args) => (
		<SiteFrame {...args}>
			<Section colorset="white">
				<Container>
					<Title
						value="Een blok in het witte paneel"
						size={2}
					/>
				</Container>
			</Section>
		</SiteFrame>
	),
};
