// Storybook stories for EventPhotoField: the event form's photo once there is one, with "Vervangen" and "Weghalen"
// (Default), and the drop area while there is none (NoPhoto). Picking a file only shows it; the form uploads it when it
// is saved.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { demoImage } from '@/materials/basics/Media/Media.stories';

import EventPhotoField from './EventPhotoField';

const meta: Meta<typeof EventPhotoField> = {
	title: 'Dashboard/Events/EventPhotoField',
	component: EventPhotoField,
	parameters: {
		layout: 'padded',
		column: 7,
		docs: {
			description: {
				component: 'The photo part of the event form ("Nieuw evenement" and "Aanpassen"): a drop area while there is no photo, and the photo with "Vervangen" and "Weghalen" once there is one. The page saves the photo; this part only picks it.',
			},
		},
	},
	args: {
		// A stored photo: its path in the bucket event-photos, shown from the demo picture Storybook serves.
		photo: {
			path: 'samen-naar-de-bios.webp',
			previewUrl: demoImage.src,
		},
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventPhotoField>;

export const Default: Story = {};

export const NoPhoto: Story = {
	args: {
		photo: undefined,
	},
};
