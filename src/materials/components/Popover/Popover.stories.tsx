// Storybook stories for Popover: the panel of a link, open under its button. On a phone it is Modal's sheet from the
// bottom, seen by picking "Telefoon 390" in the toolbar.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Button from '@/materials/basics/Button/Button';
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
		layout: 'padded',
		docs: {
			description: {
				component: 'A panel with fields that opens under the button that opens it, with a title and "Annuleren" beside a main button; on a phone it is a sheet from the bottom. The fields go in as its children, the element that opens it as `trigger`.',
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
