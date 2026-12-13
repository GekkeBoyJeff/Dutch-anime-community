// Storybook stories for MessageConversation: an open mail conversation with a file, and answers that went out, wait for
// mail-sync and were refused, with "Opnieuw versturen" (Default), and an open form of the site that is in the archive,
// sent by a member whose Discord name it gives, with the name, the Discord name and its fields above the message (Form).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MessageConversation from './MessageConversation';

const meta: Meta<typeof MessageConversation> = {
	title: 'Dashboard/Messages/MessageConversation',
	component: MessageConversation,
	parameters: {
		layout: 'padded',
		dashboard: true,
		docs: {
			description: {
				component: 'An open conversation in "Berichten", as a chat: what it is and where it came in, its subject and who it is with, the button to archive it and a ⋯ menu, and the member who sent it when they are known; what they sent on the left and the answers of DAC on the right, with how far sending got and "Opnieuw versturen" for one the mail server refused; and the field to answer at the bottom, which sends the answer itself.',
			},
		},
	},
	args: {
		topic: 'cons',
		place: 'Mail op contact@example.com',
		title: '[Cons] Standplaats op Voorbeeldcon 2027',
		contactName: 'Voorbeeldcon',
		contactAddress: 'organisatie@example.com',
		action: {
			value: 'Archiveren',
			icon: 'archive',
			iconPosition: 'start',
			variant: 'secondary',
			onClick: fn(),
		},
		menuLabel: 'Meer acties voor [Cons] Standplaats op Voorbeeldcon 2027',
		menuItems: [
			{
				label: 'Markeren als ongelezen',
				icon: 'mail',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
		items: [
			{
				key: 'mail-801',
				author: 'Voorbeeldcon',
				at: '2026-12-08T15:30:00Z',
				text: 'Hallo DAC, hebben jullie volgend jaar weer interesse in een standplaats? In de bijlage staat de plattegrond met de plekken die nog vrij zijn.',
				state: 'received',
				attachments: [
					{
						id: 41,
						file_name: 'plattegrond-voorbeeldcon.pdf',
						content_type: 'application/pdf',
						size_bytes: 482000,
					},
				],
			},
			{
				key: 'answer-502',
				answerId: 502,
				author: 'DAC',
				at: '2026-12-08T17:05:00Z',
				text: 'Zeker! Wij denken aan plek B12, bij de ingang van de tweede hal.',
				state: 'sent',
			},
			{
				key: 'answer-503',
				answerId: 503,
				author: 'Jij',
				at: '2026-12-09T09:12:00Z',
				text: 'Kunnen we ook een stroompunt krijgen voor de tekenwedstrijd?',
				state: 'failed',
			},
			{
				key: 'answer-504',
				answerId: 504,
				author: 'Jij',
				at: '2026-12-09T09:20:00Z',
				text: 'Kunnen we ook een stroompunt krijgen voor de tekenwedstrijd?',
				state: 'waiting',
			},
		],
		target: {
			kind: 'conversation',
			id: 12,
		},
	},
};

export default meta;

type Story = StoryObj<typeof MessageConversation>;

export const Default: Story = {};

export const Form: Story = {
	args: {
		topic: 'help_mee',
		place: 'Formulier op /help-mee',
		archivedAt: '2026-12-11T09:00:00Z',
		title: 'Helpen bij de stand',
		contactName: 'Name Surname',
		contactAddress: 'naam@example.com',
		member: {
			key: 'member',
			name: 'Name Surname',
			sub: 'Lid sinds 2025 · @name.surname',
			actions: [
				{
					value: 'Bekijk in Leden',
					url: '/dashboard/leden/lid/?id=7',
					variant: 'secondary',
				},
			],
		},
		action: {
			value: 'Terug naar de inbox',
			icon: 'arrow-left',
			iconPosition: 'start',
			variant: 'secondary',
			onClick: fn(),
		},
		menuLabel: 'Meer acties voor het bericht van Name Surname',
		menuItems: [
			{
				label: 'Markeren als ongelezen',
				icon: 'mail',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
		items: [
			{
				key: 'form',
				author: 'Name Surname',
				at: '2026-12-10T11:40:00Z',
				text: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
				state: 'received',
				via: 'via het formulier',
				facts: [
					{
						label: 'Naam',
						value: 'Name Surname',
					},
					{
						label: 'Discord',
						value: '@name.surname',
					},
					{
						label: 'Leeftijd',
						value: '19',
					},
					{
						label: 'Welke dagen',
						value: 'Zaterdag',
					},
				],
			},
			{
				key: 'answer-510',
				answerId: 510,
				author: 'Jij',
				at: '2026-12-10T13:02:00Z',
				text: 'Wat leuk! We zetten je op zaterdag in het rooster en sturen je de tijden.',
				state: 'sent',
			},
		],
		target: {
			kind: 'form',
			id: 31,
		},
	},
};
