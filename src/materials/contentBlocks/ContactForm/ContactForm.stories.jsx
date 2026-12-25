import ContactForm from './ContactForm';
import { contactFormEditor } from './ContactForm.editor';

const meta = {
	title: 'ContentBlocks/Formulieren/ContactForm',
	component: ContactForm,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: contactFormEditor.startProps,
};
