import Content from './Content';

const meta = {
	title: 'Basics/Content',
	component: Content,
	argTypes: {
		size: {
			control: 'inline-radio',
			options: [undefined, 'large', 'standard', 'small'],
		},
	},
};

export default meta;

export const Default = {
	args: {
		value: '<p>Als je inlogt met Discord bewaren we je Discord-naam, je avatar en je rol. Wat je zelf invult op je profiel bewaren we ook.</p><ul><li>Je naam en je favoriete anime, voor je kaart</li><li>Hoe vaak je bij de DAC-stand was</li><li>Je aanmeldingen voor events</li></ul><h2>Waarom</h2><p>Om je kaart te maken en de community veilig te houden. Vragen? Mail naar <a href="mailto:contact@dutchanimecommunity.nl">contact@dutchanimecommunity.nl</a>.</p>',
		size: 'standard',
	},
};

