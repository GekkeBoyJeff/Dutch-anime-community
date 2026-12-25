import Button from './Button';

const meta = {
	title: 'Basics/Button',
	component: Button,
};

export default meta;

export const Default = {
	args: {
		value: 'Word lid',
		variant: 'primary',
		icon: 'arrow-up-right',
	},
};

export const Secondary = {
	args: {
		value: 'Agenda',
		variant: 'secondary',
	},
};

export const Tertiary = {
	args: {
		value: 'Kaart tonen',
		variant: 'tertiary',
		icon: 'id-card',
		iconPosition: 'start',
	},
};

export const Outline = {
	args: {
		value: 'Alle rollen',
		variant: 'outline',
	},
};

export const OutlineDanger = {
	args: {
		value: 'Niet opslaan',
		variant: 'outline-danger',
	},
};

export const OutlineOnPhoto = {
	args: {
		value: 'Meer info',
		variant: 'outline-on-photo',
	},
	parameters: {
		onPhoto: true,
	},
};

export const Discord = {
	args: {
		value: 'Inloggen met Discord',
		variant: 'discord',
		icon: 'discord',
		iconPosition: 'start',
	},
};

export const Danger = {
	args: {
		value: 'Verwijderen',
		variant: 'danger',
	},
};

export const Dashed = {
	args: {
		value: 'Kaart toevoegen',
		variant: 'dashed',
		icon: 'plus',
		iconPosition: 'start',
	},
};

export const Text = {
	args: {
		value: 'Inklappen',
		variant: 'text',
	},
};

export const TextDanger = {
	args: {
		value: 'Weghalen',
		variant: 'text-danger',
	},
};

export const TextStrong = {
	args: {
		value: 'Regel',
		variant: 'text-strong',
		icon: 'plus',
		iconPosition: 'start',
	},
};

export const TextUnderline = {
	args: {
		value: 'Wissen',
		variant: 'text-underline',
	},
};

export const Small = {
	args: {
		value: 'Opslaan',
		variant: 'primary',
		size: 'small',
	},
};

export const IconOnly = {
	args: {
		variant: 'secondary',
		icon: 'arrow-right',
		ariaLabel: 'Volgende',
	},
};

