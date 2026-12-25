import Steps from './Steps';

const meta = {
	title: 'Components/Steps',
	component: Steps,
	args: {
		ariaLabel: 'Stappen van het uploaden',
		items: [
			{ value: 'Bestand' },
			{ value: 'Controle' },
			{ value: 'Opgeslagen' },
		],
	},
};

export default meta;

export const Default = {
	args: {
		current: 0,
	},
};

export const SecondStep = {
	args: {
		current: 1,
	},
};

export const SkippedStep = {
	args: {
		ariaLabel: "Pagina's van de enquête",
		items: [
			{ value: 'Pagina 1' },
			{
				value: 'Pagina 2',
				isSkipped: true,
			},
			{ value: 'Pagina 3' },
			{ value: 'Bedankt' },
		],
		current: 2,
	},
};
