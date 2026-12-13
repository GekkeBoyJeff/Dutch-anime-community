// Storybook stories for OwnDetailsPage: "Jij › Gegevens" of a member in the team, with the form filled in from their own
// row, "Over jou" and their banner, and the card "Je gegevens" (Default), and the page when loading fails (Failed). Mock
// Service Worker answers the row and the banner's picture.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import OwnDetailsPage from './OwnDetailsPage';

// The member's own row with the columns the form changes, as the members table gives it with .single(): one object.
// The story member is in the team, so the form also shows "Over jou" and the banner, which is stored in their own folder
// of the bucket card-banners.
const DETAILS = {
	discord_name: 'Name Surname',
	display_name: 'Name',
	favourite_anime: 'Frieren',
	card_photo: 'discord',
	shows_in_who_goes: true,
	about: 'Regelt de stand op de cons en houdt de Discord gezellig.',
	card_banner_path: '1/banner.webp',
	shows_card_banner: true,
};

// The banner's picture, which the bucket's public address answers with: a drawn banner, so no picture is fetched from
// anywhere.
const BANNER = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400"><rect width="1200" height="400" fill="#4a2545"/><circle cx="960" cy="200" r="150" fill="#f5d77a"/></svg>';

const meta: Meta<typeof OwnDetailsPage> = {
	title: 'Dashboard/Me/OwnDetailsPage',
	component: OwnDetailsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/gegevens/',
			},
		},
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(DETAILS)),
			http.get('*/storage/v1/object/public/card-banners/*', () => HttpResponse.text(BANNER, {
				headers: { 'content-type': 'image/svg+xml' },
			})),
		],
		docs: {
			description: {
				component: '"Jij › Gegevens": what you can change about yourself (the name on your card, your favourite anime, the photo on your card, whether the site shows that you go to an event; in the team also a few words for the back of your card and your own banner), downloading everything DAC keeps about you, and deleting your account. "Opslaan" is in the header; Enter in a field saves too.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnDetailsPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
