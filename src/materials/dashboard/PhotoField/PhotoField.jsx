import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';

/**
 * PhotoField is one photo in a form: the photo with its name, a button to take another and one to take it out, or while
 * there is none an empty frame with a button to choose one. Where the photo comes from (the device, the library) is up
 * to the field that fills it (EventPhotoField, BlockImageField).
 */
const PhotoField = ({
	media,
	name,
	text,
	disabled = false,
	onReplace,
	onRemove,
}) => (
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
