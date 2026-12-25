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
		docs: {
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
