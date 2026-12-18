// Storybook stories for Modal: a dialog, a red one that removes something, one with a third way out between its two
// buttons, a wide one, a drawer from the right and one about a person, with their face above the title and a cross,
// because it has no cancel button.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import Modal from './Modal';

const meta: Meta<typeof Modal> = {
	title: 'Components/Modal',
	component: Modal,
	args: {
		onClose: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component:
					'A dialog for a decision that needs a second look. It always says what happens next. A dialog with a cancel button has no cross: the cancel button, Escape and a click beside it close it; one without a cancel button (`cancelLabel` empty, or no `confirmLabel`) has its cross, on a phone too. On a phone it is a sheet from the bottom that a finger drags down to close (the grip on top shows that it can), with its buttons stacked: the main one on top, then `action`, and the cancel button at the bottom. As a drawer (`isDrawer`) it is a panel from the right for adding something to a list without leaving it, with its cross; the form goes in as its children.',
			},
			// An open dialog covers the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 520,
			},
		},
	},
	// What a dialog holds is JSX children, so the render puts one field inside; everything else comes from args.
	render: (args) => (
		<Modal {...args}>
			<Field label="Bericht · niet verplicht">
				<TextArea
					rows={3}
				/>
			</Field>
		</Modal>
	),
};

export default meta;

type Story = StoryObj<typeof Modal>;

export const Default: Story = {
	args: {
		open: true,
		title: 'Samen naar de bios publiceren?',
		text: 'Er komt niets vanzelf in Discord. Wil je het daar delen, kopieer dan de link.',
		confirmLabel: 'Publiceren',
	},
};

export const Danger: Story = {
	args: {
		open: true,
		variant: 'danger',
		title: 'Samen naar de bios verwijderen?',
		text: 'De 12 aanmeldingen krijgen een melding dat het niet doorgaat. Het verdwijnt van de site en uit de agenda. Dit kan niet terug.',
		confirmLabel: 'Verwijderen',
	},
};

export const WithAction: Story = {
	args: {
		open: true,
		title: 'Je afsluiting is niet opgeslagen',
		text: 'Sla hem op voor je teruggaat, of laat je wijzigingen vallen.',
		confirmLabel: 'Opslaan',
		cancelLabel: 'Verder bewerken',
		action: {
			value: 'Niet opslaan',
			variant: 'outline-danger',
			onClick: fn(),
		},
	},
	render: (args) => <Modal {...args} />,
};

export const Wide: Story = {
	args: {
		open: true,
		size: 'wide',
		title: 'Enquête versturen',
		text: 'Daarna kan hij niet meer veranderen: iedereen beantwoordt dezelfde vragen.',
		confirmLabel: 'Versturen',
		cancelLabel: 'Niet versturen',
	},
};

export const Drawer: Story = {
	args: {
		open: true,
		isDrawer: true,
		title: 'Kosten toevoegen',
		text: 'Geld › Kosten',
		confirmLabel: 'Toevoegen',
	},
};

export const Person: Story = {
	args: {
		open: true,
		avatar: { name: 'Name Surname' },
		title: 'Name Surname',
		text: 'Programma en panels · Dutch Comic Con',
	},
};
