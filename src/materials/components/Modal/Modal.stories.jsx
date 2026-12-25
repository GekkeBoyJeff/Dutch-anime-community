import { expect, fn, screen } from 'storybook/test';

import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import Modal from './Modal';

const meta = {
	title: 'Components/Modal',
	component: Modal,
	args: {
		onClose: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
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

export const Default = {
	args: {
		open: true,
		title: 'Samen naar de bios publiceren?',
		text: 'Er komt niets vanzelf in Discord. Wil je het daar delen, kopieer dan de link.',
		confirmLabel: 'Publiceren',
	},
};

// "Publiceren" starts a save that does not end in this story: until it does, the cross, "Annuleren", Escape and a click
// beside it leave the dialog open.
export const Saving = {
	args: {
		open: true,
		title: 'Samen naar de bios publiceren?',
		text: 'Er komt niets vanzelf in Discord. Wil je het daar delen, kopieer dan de link.',
		confirmLabel: 'Publiceren',
		onConfirm: fn(() => new Promise(() => undefined)),
	},
	play: async ({ args, userEvent }) => {
		const dialog = screen.getByRole('dialog');

		await userEvent.click(screen.getByRole('button', { name: 'Publiceren' }));
		await userEvent.click(screen.getByRole('button', { name: 'Sluiten' }));
		await userEvent.click(screen.getByRole('button', { name: 'Annuleren' }));
		await userEvent.keyboard('{Escape}');
		// Beside the dialog lies the layer that holds it in the middle, which has no role to find it by.
		await userEvent.click(dialog.closest('.modal-viewport'));
		await expect(args.onClose).not.toHaveBeenCalled();
		await expect(dialog).toBeVisible();
	},
};

export const Danger = {
	args: {
		open: true,
		variant: 'danger',
		title: 'Samen naar de bios verwijderen?',
		text: 'De 12 aanmeldingen krijgen een melding dat het niet doorgaat. Het verdwijnt van de site en uit de agenda. Dit kan niet terug.',
		confirmLabel: 'Verwijderen',
	},
	render: (args) => <Modal {...args} />,
};

export const WithAction = {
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

export const Wide = {
	args: {
		open: true,
		size: 'wide',
		title: 'Enquête versturen',
		text: 'Daarna kan hij niet meer veranderen: iedereen beantwoordt dezelfde vragen.',
		confirmLabel: 'Versturen',
		cancelLabel: 'Niet versturen',
	},
};

export const Drawer = {
	args: {
		open: true,
		isDrawer: true,
		title: 'Kosten toevoegen',
		text: 'Geld › Kosten',
		confirmLabel: 'Toevoegen',
	},
};

export const Person = {
	args: {
		open: true,
		avatar: { name: 'Name Surname' },
		title: 'Name Surname',
		text: 'Programma en panels · Dutch Comic Con',
	},
};
