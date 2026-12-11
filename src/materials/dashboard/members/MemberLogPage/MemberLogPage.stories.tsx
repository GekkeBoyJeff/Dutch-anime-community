// Storybook stories for MemberLogPage: "Leden › Logboek" with a step of every filter, as the audit log answers
// (Default), an empty log (Empty), and the log when loading fails (Failed). Mock Service Worker answers the steps and
// the members they name.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MemberLogPage from './MemberLogPage';

// The moderation steps, newest first, as the audit log gives them. The lifted ban has no member who did it: Amelia
// lifts a ban after the unban server.
const STEPS = [
	{
		id: 35,
		created_at: '2026-11-12T10:30:00Z',
		action: 'note_added',
		module: 'members',
		actor_member_id: 2,
		subject_member_id: 3,
		details: {},
	},
	{
		id: 34,
		created_at: '2026-11-10T22:00:00Z',
		action: 'link_added',
		module: 'members',
		actor_member_id: 1,
		subject_member_id: 3,
		details: {
			kind: 'fight',
			other_member_id: 4,
		},
	},
	{
		id: 33,
		created_at: '2026-11-10T21:45:00Z',
		action: 'warn_given',
		module: 'members',
		actor_member_id: 1,
		subject_member_id: 3,
		details: {
			colour: 'yellow',
			ticket: 'ticket-0412',
		},
	},
	{
		id: 32,
		created_at: '2026-04-04T10:00:00Z',
		action: 'warn_revoked',
		module: 'members',
		actor_member_id: 1,
		subject_member_id: 3,
		details: { colour: 'red' },
	},
	{
		id: 31,
		created_at: '2026-04-03T19:20:00Z',
		action: 'warn_given',
		module: 'members',
		actor_member_id: 2,
		subject_member_id: 3,
		details: { colour: 'red' },
	},
	{
		id: 30,
		created_at: '2026-03-01T12:00:00Z',
		action: 'ban_lifted',
		module: 'members',
		actor_member_id: null,
		subject_member_id: 3,
		details: {},
	},
	{
		id: 29,
		created_at: '2026-02-14T16:00:00Z',
		action: 'ban_given',
		module: 'members',
		actor_member_id: 1,
		subject_member_id: 3,
		details: {},
	},
];

// The members the steps name, as the members table gives them.
const PEOPLE = [
	{
		id: 1,
		display_name: null,
		discord_name: 'Name Surname',
		discord_handle: 'namesurname',
		discord_id: '100000000000000001',
		discord_avatar_url: null,
		deleted_at: null,
	},
	{
		id: 2,
		display_name: 'Second',
		discord_name: 'Second Member',
		discord_handle: 'secondmember',
		discord_id: '200000000000000002',
		discord_avatar_url: null,
		deleted_at: null,
	},
	{
		id: 3,
		display_name: null,
		discord_name: 'Third Member',
		discord_handle: 'thirdmember',
		discord_id: '300000000000000003',
		discord_avatar_url: null,
		deleted_at: null,
	},
	{
		id: 4,
		display_name: null,
		discord_name: 'Fourth Member',
		discord_handle: 'fourthmember',
		discord_id: '400000000000000004',
		discord_avatar_url: null,
		deleted_at: null,
	},
];

const meta: Meta<typeof MemberLogPage> = {
	title: 'Dashboard/Members/MemberLogPage',
	component: MemberLogPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/leden/logboek/',
			},
		},
		msw: [
			http.get('*/rest/v1/audit_log', () => HttpResponse.json(STEPS)),
			http.get('*/rest/v1/members', () => HttpResponse.json(PEOPLE)),
		],
		docs: {
			description: {
				component: '"Leden › Logboek": every moderation step (warns, bans, notes, links) with who did it and when, filtered and searched on the page.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MemberLogPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/audit_log', () => HttpResponse.json([])),
			http.get('*/rest/v1/members', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
