import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import type { ComponentProps } from 'react';

import Button from '@/materials/basics/Button/Button';
import { demoVideo } from '@/materials/basics/Media/Media.stories';

import VideoLightbox from './VideoLightbox';

const meta: Meta<typeof VideoLightbox> = {
	title: 'Components/VideoLightbox',
	component: VideoLightbox,
	parameters: {
		docs: {
			description: {
				component:
					'A full-screen overlay that plays one video file.',
			},
		},
	},
	// A button opens the lightbox, so open and close can be tried out.
	render: function Render(args: Partial<ComponentProps<typeof VideoLightbox>>) {
		const [open, setOpen] = useState(false);

		return (
			<>
				<Button
					value="Bekijk video"
					onClick={() => setOpen(true)}
				/>
				<VideoLightbox {...args} open={open} onClose={() => setOpen(false)} />
			</>
		);
	},
};

export default meta;

type Story = StoryObj<typeof VideoLightbox>;

export const Default: Story = {
	args: {
		src: demoVideo.src,
		title: 'Voorbeeldvideo',
	},
};
