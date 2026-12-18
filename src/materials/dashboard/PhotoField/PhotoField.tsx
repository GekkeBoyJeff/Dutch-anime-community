// PhotoField is one photo in a form: the photo with its name, a button to take another and one to take it out, or while
// there is none an empty frame with a button to choose one. Where the photo comes from (the device, the library) is up to
// the field that fills it (EventPhotoField, BlockImageField).

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';

export type PhotoFieldProps = {
	// The photo. Defaults to none: the frame is empty.
	media?: MediaProps;
	// Its file name, or what stands there without one ("Nog geen foto").
	name: string;
	// A line under the name, such as where it shows. Defaults to none.
	text?: string;
	// Hides the buttons, for someone who may only read. Defaults to false.
	disabled?: boolean;
	// Called by "Vervangen", and by "Kiezen" while there is no photo.
	onReplace: () => void;
	// Called by "Weghalen".
	onRemove: () => void;
};

const PhotoField = ({
	media,
	name,
	text,
	disabled = false,
	onReplace,
	onRemove,
}: PhotoFieldProps) => (
	<div className={classNames('photo-field', !media && 'is-empty')}>
		<span className="photo-field-frame">
			{media && (
				<Media
					{...media}
					ratio="4by3"
					size={152}
				/>
			)}
			{!media && <Icon name="image" />}
		</span>
		<div className="photo-field-body">
			<p className="body is-small photo-field-name">{name}</p>
			{text && <p className="body is-caption photo-field-text">{text}</p>}
			{!disabled && (
				<div className="photo-field-actions">
					<Button
						variant="outline"
						size="compact"
						icon="upload"
						value={media ? 'Vervangen' : 'Kiezen'}
						onClick={onReplace}
					/>
					{media && (
						<Button
							variant="outline-danger"
							size="compact"
							value="Weghalen"
							onClick={onRemove}
						/>
					)}
				</div>
			)}
		</div>
	</div>
);

export default PhotoField;
