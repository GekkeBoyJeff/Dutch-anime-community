import PhotoMosaic from './PhotoMosaic';
import { photoMosaicEditor } from './PhotoMosaic.editor';

const meta = {
	title: 'ContentBlocks/Beeld/PhotoMosaic',
	component: PhotoMosaic,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: photoMosaicEditor.startProps,
};

export const ThreePhotos = {
	args: {
		heading: {
			label: 'Foto’s',
			title: 'Zo ziet de stand eruit.',
		},
		items: [
			{
				src: '/media/dcc-winter-stand.webp',
				alt: 'De groep bij de stand op Dutch Comic Con winter',
			},
			{
				src: '/media/efteling-groep.webp',
				alt: 'De groep in de Efteling',
			},
			{
				src: '/media/picknick-groep.webp',
				alt: 'De groep bij de picknick in het Zuiderpark',
			},
		],
	},
};
