// BlockImageField is a photo from the media library, as the page editor asks for one (a block's photo, the page's share
// image): the picture itself with its file name, a button that opens the library and a line that takes the photo out
// again. FileUpload does not fit here: a photo is chosen from what is in the library, where a new one can be uploaded.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { getFileName } from '@/lib/getFileName';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import MediaPicker from '@/materials/dashboard/content/MediaPicker/MediaPicker';
import Field from '@/materials/forms/Field/Field';

export type BlockImageFieldProps = {
	// The name above the field. Defaults to none, where the head of its group already says it ("Foto" under "Foto").
	label?: string;
	// A line under the name, such as the size the picture is shown at. Defaults to none.
	hint?: string;
	// The address of the photo, or empty for none.
	value: string;
	// Whether the buttons are locked, for someone who may only read.
	disabled: boolean;
	// Called with the library path of the chosen photo, or undefined when it is taken out.
	onChange: (path: string | undefined) => void;
};

const BlockImageField = ({
	label,
	hint,
	value,
	disabled,
	onChange,
}: BlockImageFieldProps) => {
	const [isPicking, setIsPicking] = useState(false);

	return (
		<Field
			label={label}
			description={hint}
			className={classNames('block-image-field', !value && 'is-empty')}
		>
			<span className="block-image-field-row">
				<span className="block-image-field-thumb">
					{value && (
						<Media
							src={value}
							size={96}
							ratio="4by3"
							mode={value.endsWith('.svg') ? 'fit' : 'fill'}
						/>
					)}
					{!value && <Icon name="image" />}
				</span>
				<span className="block-image-field-text">
					<span className="body is-small block-image-field-name">{value ? getFileName(value) : 'Nog geen foto'}</span>
					{!disabled && (
						<Button
							variant="outline"
							size="compact"
							value={value ? 'Vervangen' : 'Kiezen'}
							icon="upload"
							onClick={() => setIsPicking(true)}
						/>
					)}
					{!disabled && value && (
						<Button
							variant="text-danger"
							value="Weghalen"
							className="block-image-field-remove"
							onClick={() => onChange(undefined)}
						/>
					)}
				</span>
			</span>
			<MediaPicker
				open={isPicking}
				onClose={() => setIsPicking(false)}
				onPick={(media) => onChange(media.path)}
			/>
		</Field>
	);
};

export default BlockImageField;
