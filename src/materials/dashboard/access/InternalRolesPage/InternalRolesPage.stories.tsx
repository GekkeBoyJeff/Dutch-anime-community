// Storybook stories for InternalRolesPage: "Beheer › Interne rollen" with one member per internal role (Default), with
// nobody holding one (Empty), and the page when loading fails (Failed). Mock Service Worker answers who holds which
// role, the access table, and the search "Wie" of "Rol geven"; giving and taking away a role are refused.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { ACCESS_CELLS } from '@/materials/dashboard/access/RolesPage/RolesPage.stories';

import InternalRolesPage from './InternalRolesPage';

// Who holds which role, oldest first, as the table of internal roles gives it with the member.
const HOLDERS = [
	{
		internal_role: 'web_developer',
		granted_at: '2026-01-10T12:00:00Z',
		member: {
			id: 4,
			display_name: null,
			discord_name: 'Fourth Member',
			discord_avatar_url: null,
			rank: 'stand_staff',
		},
	},
	{
		internal_role: 'treasurer',
		granted_at: '2026-03-14T18:30:00Z',
		member: {
			id: 2,
			display_name: 'Second',
			discord_name: 'Second Member',
			discord_avatar_url: null,
			rank: 'yakuza',
		},
	},
	{
		internal_role: 'editor',
		granted_at: '2026-05-02T10:15:00Z',
		member: {
			id: 3,
			display_name: null,
			discord_name: 'Third Member',
			discord_avatar_url: null,
			rank: 'event_manager',
		},
	},
];

// The members with an account "Wie" finds, as the members table gives them.
const FOUND_MEMBERS = [
	{
		id: 5,
		display_name: null,
		discord_name: 'Fifth Member',
		rank: 'stand_staff',
	},
	{
		id: 6,
		display_name: 'Sixth',
		discord_name: 'Sixth Member',
		rank: 'trial_yakuza',
	},
];

const meta: Meta<typeof InternalRolesPage> = {
	title: 'Dashboard/Access/InternalRolesPage',
	component: InternalRolesPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/beheer/interne-rollen/',
			},
		},
		msw: [
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json(HOLDERS)),
			http.get('*/rest/v1/module_access', () => HttpResponse.json(ACCESS_CELLS)),
			http.get('*/rest/v1/members', () => HttpResponse.json(FOUND_MEMBERS)),
		],
		docs: {
			description: {
				component: '"Beheer › Interne rollen": who is "Redacteur", "Penningmeester" or "Web-developer", and what each role gives. "Rol geven" opens a dialog with a member search; "Afhalen" asks first and says what the member loses.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof InternalRolesPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json([])),
			http.get('*/rest/v1/module_access', () => HttpResponse.json(ACCESS_CELLS)),
			http.get('*/rest/v1/members', () => HttpResponse.json(FOUND_MEMBERS)),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
