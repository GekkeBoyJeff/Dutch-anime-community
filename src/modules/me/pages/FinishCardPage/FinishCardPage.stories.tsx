// Storybook stories for FinishCardPage: "Kaart afmaken" of a member who just signed in for the first time (Default), each
// step as its address names it (Name, Photo, Anime, Notifications), the step only someone in the team has (About), the
// question about notifications on an iPhone in the browser (NotificationsOnIphone), the end (Done), and the page when
// loading fails (Failed). Mock Service Worker answers the member's row and card, the titles of anime, and no stored push
// subscription, so "Done" says notifications are off. What it says after a yes that the device refused cannot be shown:
// the tests have no key for pushes, and without one no device is asked.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { ANIME_TITLES_ANSWER } from '@/modules/me/components/CardAnimeField/CardAnimeField.stories';

import FinishCardPage from './FinishCardPage';

// The row of a member as Discord filled it in, with the columns the card and the steps read.
const NEW_MEMBER = {
	discord_name: 'Name Surname',
	discord_handle: 'namesurname',
	discord_avatar_url: '/media/demo-avatar.jpg',
	display_name: null,
	favourite_anime: null,
	about: null,
	card_photo: 'discord',
	card_photo_url: '/media/demo-avatar.jpg',
	show_on_thank_you_wall: false,
	shows_in_who_goes: false,
	rank: 'member',
	answered_card_steps: [],
};

// What the page asks for, for a member whose row is like this.
const answerMember = (member: object) => [
	http.get('*/rest/v1/members', () => HttpResponse.json(member)),
	http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
	http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
		tier: null,
		since: null,
		total_cents: 0,
		may_be_on_thank_you_wall: false,
	})),
	http.head('*/rest/v1/scans', () => new HttpResponse(null, {
		headers: {
			'content-range': '*/0',
			'access-control-expose-headers': 'content-range',
		},
	})),
	http.get('*/rest/v1/push_subscriptions', () => HttpResponse.json([])),
	ANIME_TITLES_ANSWER,
];

// The page at one step (?stap=).
const openAt = (stap?: string) => ({
	navigation: {
		pathname: '/dashboard/jij/kaart-afmaken/',
		query: stap ? { stap } : {},
	},
});

const meta: Meta<typeof FinishCardPage> = {
	title: 'Dashboard/Me/FinishCardPage',
	component: FinishCardPage,
	parameters: {
		layout: 'fullscreen',
		dashboard: 'member',
		fullScreenTool: true,
		nextjs: openAt(),
		msw: answerMember(NEW_MEMBER),
		docs: {
			description: {
				component: '"Kaart afmaken", after the first sign-in: the name, the photo, the favourite anime, for the team a few words about yourself, and whether you want notifications, one question at a time beside the card that changes with it. Every "Verder" saves its step; "Later" leaves the rest for Start.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FinishCardPage>;

export const Default: Story = {};

export const Name: Story = {
	parameters: { nextjs: openAt('naam') },
};

export const Photo: Story = {
	parameters: { nextjs: openAt('foto') },
};

export const Anime: Story = {
	parameters: { nextjs: openAt('anime') },
};

// The card turns to its back, where the words will stand.
export const About: Story = {
	parameters: {
		dashboard: true,
		nextjs: openAt('over-jou'),
		msw: answerMember({
			...NEW_MEMBER,
			rank: 'stand_staff',
			about: 'Staat sinds 2024 op de stand. Help je graag op weg bij de fotobooth, en praat eindeloos over Haikyu!! en volleybal.',
			answered_card_steps: ['name', 'photo', 'anime'],
		}),
	},
};

export const Notifications: Story = {
	parameters: { nextjs: openAt('meldingen') },
};

// Safari on an iPhone has no push: the story takes it away from its own browser, and gives it back afterwards.
export const NotificationsOnIphone: Story = {
	parameters: { nextjs: openAt('meldingen') },
	beforeEach: () => {
		const { PushManager } = window;

		Reflect.deleteProperty(window, 'PushManager');
		Object.defineProperty(navigator, 'userAgent', {
			value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Version/26.0 Mobile/15E148 Safari/604.1',
			configurable: true,
		});

		return () => {
			window.PushManager = PushManager;
			Reflect.deleteProperty(navigator, 'userAgent');
		};
	},
};

export const Done: Story = {
	parameters: {
		msw: answerMember({
			...NEW_MEMBER,
			favourite_anime: 'Frieren: Beyond Journey’s End',
			answered_card_steps: ['name', 'photo', 'anime', 'notifications'],
		}),
	},
};

export const Failed: Story = {
	parameters: { msw: [] },
};
