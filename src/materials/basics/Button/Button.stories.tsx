import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Button from './Button';

const meta: Meta<typeof Button> = {
	title: 'Basics/Button',
	component: Button,
	parameters: {
		docs: {
			description: {
				component:
					'A button, or a link that looks like one. Use `primary` for the one main action on a screen.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Button>;

export const Default: Story = {
	args: {
		value: 'Word lid',
		variant: 'primary',
		icon: 'arrow-up-right',
	},
};

export const Secondary: Story = {
	args: {
		value: 'Agenda',
		variant: 'secondary',
	},
};

export const Tertiary: Story = {
	args: {
		value: 'Kaart tonen',
		variant: 'tertiary',
		icon: 'id-card',
		iconPosition: 'start',
	},
};

export const Outline: Story = {
	args: {
		value: 'Alle rollen',
		variant: 'outline',
	},
};

export const OutlineDanger: Story = {
	args: {
		value: 'Niet opslaan',
		variant: 'outline-danger',
	},
};

export const OutlineOnPhoto: Story = {
	args: {
		value: 'Meer info',
		variant: 'outline-on-photo',
	},
	parameters: {
		onPhoto: true,
	},
};

export const Discord: Story = {
	args: {
		value: 'Inloggen met Discord',
		variant: 'discord',
		icon: 'discord',
		iconPosition: 'start',
	},
};

export const Danger: Story = {
	args: {
		value: 'Verwijderen',
		variant: 'danger',
	},
};

export const Dashed: Story = {
	args: {
		value: 'Kaart toevoegen',
		variant: 'dashed',
		icon: 'plus',
		iconPosition: 'start',
	},
};

export const Text: Story = {
	args: {
		value: 'Inklappen',
		variant: 'text',
	},
};

export const TextDanger: Story = {
	args: {
		value: 'Weghalen',
		variant: 'text-danger',
	},
};

export const TextStrong: Story = {
	args: {
		value: 'Regel',
		variant: 'text-strong',
		icon: 'plus',
		iconPosition: 'start',
	},
};

export const TextUnderline: Story = {
	args: {
		value: 'Wissen',
		variant: 'text-underline',
	},
};

export const Small: Story = {
	args: {
		value: 'Opslaan',
		variant: 'primary',
		size: 'small',
	},
};

export const IconOnly: Story = {
	args: {
		variant: 'secondary',
		icon: 'arrow-right',
		ariaLabel: 'Volgende',
	},
};

