import { useState } from 'react';

import { getFileName } from '@/lib/getFileName';
import PhotoField from '@/materials/dashboard/PhotoField/PhotoField';
import Field from '@/materials/forms/Field/Field';
import MediaPicker from '@/modules/content/components/MediaPicker/MediaPicker';

export type BlockImageFieldProps = {
	// The name above the field. Defaults to none, where the head of its group already says it ("Foto" under "Foto").
	label?: string;
	// A line under the name, such as the size the picture is shown at.
	hint?: string;
	// The address of the photo, or empty for none.
	value: string;
	// Whether the buttons are locked, for someone who may only read.
	disabled: boolean;
	// Called with the library path of the chosen photo, or undefined when it is taken out.
	onValueChange: (path: string | undefined) => void;
};

/**
 * BlockImageField is a photo from the media library, as the page editor asks for one (a block's photo, the page's share
 * image): the picture itself with its file name, a button that opens the library and a line that takes the photo out
 * again. FileUpload does not fit here: a photo is chosen from what is in the library, where a new one can be uploaded.
 */
const BlockImageField = ({
	label,
	hint,
	value,
	disabled,
	onValueChange,
}: BlockImageFieldProps) => {
	const [isPicking, setIsPicking] = useState(false);

	return (
		<Field
			label={label}
			description={hint}
		>
			<PhotoField
				media={value
					? {
						src: value,
						mode: value.endsWith('.svg') ? 'fit' : 'fill',
					}
					: undefined}
				name={value ? getFileName(value) : 'Nog geen foto'}
				disabled={disabled}
				onReplace={() => setIsPicking(true)}
				onRemove={() => onValueChange(undefined)}
			/>
			<MediaPicker
				open={isPicking}
				onClose={() => setIsPicking(false)}
				onPick={(media) => onValueChange(media.path)}
			/>
		</Field>
	);
};

export default BlockImageField;
