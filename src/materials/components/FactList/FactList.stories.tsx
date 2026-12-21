import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import FactList from './FactList';

const meta: Meta<typeof FactList> = {
	title: 'Components/FactList',
	component: FactList,
	parameters: {
		docs: {
			description: {
				component: 'Short facts, each a label with what it says: the programme of an event, what is good to know before you go, or who Amelia is. The variant end-value puts each value at the end of its line, for the sums on Geld; grid puts the facts two by two, each label above its value, for a member\'s own details on Jij; label-column writes them in small type in a label column of one width; two-column puts them two by two in plain text, a line without a label across both, for Informatie of a con.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FactList>;

export const Default: Story = {
	args: {
		items: [
			{
				label: 'Mee',
				value: 'Je eigen spel, als je wilt. Drinken is er.',
			},
			{
				label: 'Leeftijd',
				value: '18+',
			},
			{
				label: 'Toegang',
				value: 'Begane grond, met een rustige hoek om even bij te komen.',
			},
		],
	},
};

export const StrongValue: Story = {
	args: {
		...Default.args,
		variant: 'strong-value',
	},
};

export const EndValue: Story = {
	args: {
		variant: 'end-value',
		items: [
			{
				label: 'Kosten',
				value: '€ 201,30',
			},
			{
				label: 'Inkomsten',
				value: '€ 315,00',
			},
			{
				label: 'Resultaat',
				value: '+ € 113,70',
				isTotal: true,
				tone: 'positive',
			},
			{
				label: 'Declaraties te betalen',
				value: '€ 42,50',
			},
		],
	},
};

export const Grid: Story = {
	args: {
		variant: 'grid',
		items: [
			{
				label: 'Lid sinds',
				value: 'Januari 2024',
			},
			{
				label: 'Foto op je kaart',
				value: 'Discord-foto',
			},
			{
				label: 'Favoriete anime',
				value: 'Frieren',
			},
			{
				label: 'Rang',
				value: 'Lid',
			},
		],
	},
};

export const LabelColumn: Story = {
	args: {
		variant: 'label-column',
		items: [
			{
				label: 'Ingang',
				value: 'Hal 7, ingang voor standhouders aan de noordkant',
			},
			{
				label: 'Polsbandjes',
				value: '6 voor de stand; ophalen bij de infostand tijdens de opbouw',
			},
			{
				label: 'Namen doorgeven',
				value: 'Voor 1 juni, via het portaal',
			},
		],
	},
};

export const Stacked: Story = {
	args: {
		variant: 'stacked',
		items: [
			{
				label: 'Naam',
				value: 'Name Surname',
			},
			{
				label: 'Wanneer kun je helpen?',
				value: 'Zaterdag, en een keer op zondag',
			},
			{
				label: 'Bericht',
				value: 'Ik kom al twee jaar naar de stand en wil graag helpen, vooral met de fotobooth.',
			},
			{
				label: 'Website',
				value: 'example.com',
				url: 'https://example.com',
			},
		],
	},
};

// Informatie of a con: two by two, and a line without a label across both columns.
export const TwoColumn: Story = {
	args: {
		variant: 'two-column',
		items: [
			{
				label: '',
				value: 'Iedereen van de stand is er minstens 8 uur per dag',
			},
			{
				label: 'Sponsors',
				value: 'Geen merken of sponsors op de stand zonder toestemming',
			},
			{
				label: 'Foto’s',
				value: 'Van bezoekers alleen met hun toestemming',
			},
		],
	},
};

export const WithAction: Story = {
	args: {
		variant: 'stacked',
		items: [
			{
				label: 'Organisatie',
				value: 'Jaarbeurs',
			},
			{
				label: 'E-mail',
				value: 'name@example.com',
				action: {
					variant: 'outline',
					icon: 'copy',
					ariaLabel: 'E-mailadres kopiëren',
					onClick: fn(),
				},
			},
		],
	},
};
