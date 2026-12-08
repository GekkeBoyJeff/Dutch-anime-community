'use client';

// A photo from the media library, as the page editor asks for one (a block's photo, the page's share image): the
// picture itself with its file name, a button that opens the library and a line that takes the photo out again, for a
// photo chosen by mistake. FileUpload does not fit here: a photo is chosen from what is in the library, where a new one
// can also be uploaded.

// 'use client' makes this part also run in the browser: whether the library is open is React state.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { getFileName } from '@/lib/getFileName';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Field from '@/materials/forms/Field/Field';

import MediaPicker from '../../_parts/MediaPicker';

type ImageFieldProps = {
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

const ImageField = ({
	label,
	hint,
	value,
	disabled,
	onChange,
}: ImageFieldProps) => {
	const [isPicking, setIsPicking] = useState(false);

	return (
		<Field
			label={label}
			description={hint}
			className={classNames('image-field', !value && 'is-empty')}
		>
			<span className="image-field-row">
				<span className="image-field-thumb">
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
				<span className="image-field-text">
					<span className="body is-small image-field-name">{value ? getFileName(value) : 'Nog geen foto'}</span>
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
							className="image-field-remove"
							onClick={() => onChange(undefined)}
						/>
					)}
				</span>
			</span>
			<MediaPicker
				open={isPicking}
				onOpenChange={setIsPicking}
				onPick={(media) => onChange(media.path)}
			/>
		</Field>
	);
};

export default ImageField;
