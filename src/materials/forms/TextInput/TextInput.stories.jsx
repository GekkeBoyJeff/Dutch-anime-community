import TextInput from './TextInput';

const meta = {
	title: 'Forms/TextInput',
	component: TextInput,
	args: {
		'aria-label': 'Weergavenaam',
		defaultValue: 'Name Surname',
	},
};

export default meta;

export const Default = {};

export const Small = {
	args: {
		'aria-label': 'Naam',
		size: 'small',
		defaultValue: 'Samen naar de bios',
	},
};

export const DateValue = {
	name: 'Date',
	args: {
		'aria-label': 'Datum',
		type: 'date',
		icon: 'calendar',
		defaultValue: '2026-12-20',
	},
};

export const Plain = {
	args: {
		'aria-label': 'Naam van pagina 1',
		variant: 'plain',
		size: 'compact',
		placeholder: 'Naam',
		defaultValue: 'Over jou',
	},
};
