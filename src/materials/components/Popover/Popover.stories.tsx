// Storybook stories for Popover: the panel of a link, open under its button (Default); the same panel with a red action
// at the start of its buttons and only "Klaar" beside it, for fields that change things as they are used (WithAction);
// a panel about one person, with their face and mail address, what is known about them and a link, without buttons
// of its own (Person); and a list to tick, as wide as its button, with how many are ticked beside "Klaar" (List). On a phone it is Modal's sheet from the bottom, seen by picking "Telefoon 390" in the toolbar.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Button from '@/materials/basics/Button/Button';
import FactList from '@/materials/components/FactList/FactList';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import Popover from './Popover';

const meta: Meta<typeof Popover> = {
	title: 'Components/Popover',
	component: Popover,
	args: {
		onOpenChange: fn(),
		onConfirm: fn(),
	},
	parameters: {
		// Known: the popup has no name for a screen reader (aria-dialog-name).
		a11y: { test: 'todo' },
		layout: 'padded',
		docs: {
			description: {
				component: 'A panel that opens under the button that opens it, with a title and "Annuleren" beside a main button, or, without a main button, only what it shows, such as the person behind a name with their face and a line under the title; on a phone it is a sheet from the bottom. The fields or what it shows go in as its children, the element that opens it as `trigger`. `cancelLabel` changes or (empty) leaves out "Annuleren"; `action` adds one more button at the start of the row, and `note` a short text there. `variant="list"` makes it a list to choose from, as wide as its button, with a small grey title.',
			},
			// An open panel stands over the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 360,
			},
		},
	},
	// The button that opens it and its fields are JSX, so the render puts in a button and two fields; everything else
	// comes from args.
	render: (args) => (
		<Popover
			{...args}
			trigger={(
				<Button
					variant="outline"
					size="small"
					value="Link"
				/>
			)}
		>
			<Field label="Tekst">
				<TextInput
					size="small"
					defaultValue="de agenda"
				/>
			</Field>
			<Field label="Adres">
				<TextInput
					size="small"
					inputMode="url"
					placeholder="https://… of /agenda"
				/>
			</Field>
		</Popover>
	),
};

export default meta;

type Story = StoryObj<typeof Popover>;

export const Default: Story = {
	args: {
		open: true,
		title: 'Link',
		confirmLabel: 'Toevoegen',
	},
};

export const WithAction: Story = {
	args: {
		open: true,
		title: 'Link',
		confirmLabel: 'Klaar',
		cancelLabel: '',
		action: {
			value: 'Link weghalen',
			variant: 'text-danger',
			onClick: fn(),
		},
	},
};

export const Person: Story = {
	args: {
		open: true,
		title: 'Name Surname',
		text: 'naam@example.com',
		avatar: { name: 'Name Surname' },
	},
	render: (args) => (
		<Popover
			{...args}
			trigger={(
				<Button
					variant="text"
					value="Name Surname"
				/>
			)}
		>
			<FactList
				items={[
					{
						label: 'Discord',
						value: '@name.surname',
					},
					{
						label: 'Lid sinds',
						value: 'maart 2025',
					},
				]}
				variant="end-value"
			/>
			<Button
				value="Bekijk in Leden"
				icon="user"
				variant="outline"
				size="small"
				url="/dashboard/leden/lid/?id=7"
				isWide
			/>
		</Popover>
	),
};

export const List: Story = {
	args: {
		open: true,
		variant: 'list',
		title: 'Kies een of meer',
		note: '1 gekozen',
		confirmLabel: 'Klaar',
		cancelLabel: '',
	},
	render: (args) => (
		<Popover
			{...args}
			trigger={(
				<Button
					variant="outline"
					value="Houders"
					icon="chevron-down"
					iconPosition="end"
					isWide
				/>
			)}
		>
			<CheckboxGroup
				ariaLabel="Houders"
				items={[
					{
						value: '1',
						label: 'Name Surname',
					},
					{
						value: '2',
						label: 'Second Member',
					},
				]}
				value={['1']}
				onValueChange={fn()}
			/>
		</Popover>
	),
};
