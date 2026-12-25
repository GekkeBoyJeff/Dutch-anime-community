import Chat from './Chat';

const meta = {
	title: 'Components/Chat',
	component: Chat,
};

export default meta;

export const Default = {
	args: {
		channel: 'welkom',
		items: [
			{
				name: 'Noor',
				time: '19:42',
				text: 'Kost het iets om lid te worden?',
			},
			{
				name: 'Amelia',
				avatar: { src: '/media/amelia-gluurt.webp' },
				time: '19:42',
				text: 'Nee, lid zijn is <strong>gratis</strong>. Wie wil, steunt DAC één keer, als het uitkomt.',
				isBot: true,
			},
		],
		media: {
			src: '/media/amelia-gluurt.webp',
			alt: '',
		},
	},
};
