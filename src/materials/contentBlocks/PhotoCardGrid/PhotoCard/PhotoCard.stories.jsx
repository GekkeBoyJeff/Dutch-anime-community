import PhotoCard from './PhotoCard';

const meta = {
	title: 'Components/PhotoCard',
	component: PhotoCard,
};

export default meta;

export const Default = {
	args: {
		title: 'Spelletjesmiddag',
		line: 'Za 25 oktober · Den Haag',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/agenda',
	},
};

export const TextOnTop = {
	args: {
		title: 'Meetups',
		line: 'Spelletjes, bios, tekenen.',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/agenda',
		isTextOnTop: true,
	},
};

export const WithoutPhoto = {
	args: {
		title: 'R.E.P.O-gamenight',
		line: 'Vrijdag 4 december · Discord',
		placeholder: 'sage',
		url: '/agenda',
	},
};
