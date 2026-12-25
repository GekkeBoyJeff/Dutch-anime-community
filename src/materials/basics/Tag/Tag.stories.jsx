import Tag from './Tag';

const meta = {
	title: 'Basics/Tag',
	component: Tag,
};

export default meta;

export const Default = {
	args: {
		value: 'Gratis',
	},
};

export const Purple = {
	args: {
		value: 'Con',
		tone: 'purple',
	},
};

export const Butter = {
	args: {
		value: 'Stand',
		tone: 'butter',
	},
};

export const Glass = {
	args: {
		value: 'Eerstvolgende meetup',
		tone: 'glass',
	},
	parameters: {
		onPhoto: true,
	},
};

export const Good = {
	args: {
		value: 'In orde',
		tone: 'good',
	},
};

export const Open = {
	args: {
		value: 'Open',
		tone: 'open',
	},
};

export const GoodText = {
	args: {
		value: 'Staff ziet dit',
		tone: 'good-text',
		icon: 'eye',
	},
};

export const Pill = {
	args: {
		value: 'Live',
		tone: 'good',
		isPill: true,
	},
};

export const Count = {
	args: {
		value: '3',
		tone: 'count',
	},
};

export const Small = {
	args: {
		value: 'Bot',
		tone: 'ink',
		size: 'small',
	},
};

export const Control = {
	args: {
		value: 'Publieksscherm verbonden',
		tone: 'good',
		look: 'control',
	},
};
