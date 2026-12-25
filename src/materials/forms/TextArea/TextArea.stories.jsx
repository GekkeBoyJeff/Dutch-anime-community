import TextArea from './TextArea';

const meta = {
	title: 'Forms/TextArea',
	component: TextArea,
	args: {
		'aria-label': 'Je bericht',
		placeholder: 'Waar kunnen we je mee helpen?',
	},
};

export default meta;

export const Default = {};

export const Small = {
	args: {
		size: 'small',
		placeholder: undefined,
		defaultValue: 'Kun je een scherpere foto sturen? De bon is niet leesbaar.',
	},
};
