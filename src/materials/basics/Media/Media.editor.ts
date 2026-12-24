// The fields of a photo (Media) in the page editor: the photo, its description for whoever cannot see it, and the point
// that stays in view when it is cropped.

import type { BlockField } from '@/modules/content/lib/blockEditor';

// prefix goes before each path: 'media.' for a photo stored as the prop media, '' for an item of a list that is a
// photo itself ({ src, alt, crop }).
export const createPhotoFields = (prefix: string): BlockField[] => [
	{
		kind: 'image',
		path: `${prefix}src`,
		label: 'Foto',
		altPath: `${prefix}alt`,
	},
	{
		kind: 'textarea',
		path: `${prefix}alt`,
		label: 'Beschrijving',
		max: 120,
		hint: 'Voor wie de foto niet ziet.',
	},
	{
		kind: 'focus',
		path: `${prefix}crop`,
		label: 'Wat in beeld blijft',
		srcPath: `${prefix}src`,
		hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
	},
];
