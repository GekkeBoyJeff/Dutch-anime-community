// Storybook stories for Viewfinder: the corner frame and the line under it, in the room a camera screen gives it
// (Default), and the smaller, dim frame with an icon while the camera is off (CameraOff). Storybook has no camera, so
// the picture never plays: the corners keep breathing and the line says "Camera starten…".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Viewfinder from './Viewfinder';

const meta: Meta<typeof Viewfinder> = {
	title: 'Dashboard/Viewfinder',
	component: Viewfinder,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'What a camera shows while it looks: the live picture, a frame of four corners to hold something in, and the line that says what to do. It grows into the room its screen gives it. While the camera is off the frame stays in place, smaller and dim, with an icon in it; turning the camera on opens the frame, and until the picture plays the corners breathe and the line says "Camera starten…" (Storybook has no camera, so it stays there). The corners turn green or red for what the camera just read.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		videoRef: { current: null },
		hint: 'Leg de bon plat en houd hem in het kader',
	},
};

export default meta;

type Story = StoryObj<typeof Viewfinder>;

export const Default: Story = {};

export const CameraOff: Story = {
	args: {
		icon: 'camera',
	},
};
