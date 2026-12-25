import { fn } from 'storybook/test';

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
