import Button from '@/materials/basics/Button/Button';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';

// The longest short description: what fits on a card (the counter "119 / 160").
const INTRO_LIMIT = 160;

/**
 * PostCoverHead is the head of a post in its editor, as on the site: the photo filling it, with the title and the short
 * description typed on it at the bottom, "Andere foto" at the top right and how much of the description is used.
 */
const PostCoverHead = ({
	// The library path of the post's photo, or null while it has none.
	photoPath,
	// The title as typed.
	title,
	// The short description as typed.
	intro,
	// Whether the photo, the title and the description can be changed.
	canEdit,
	// Called by "Kies een foto" or "Andere foto".
	onPick,
	// Called with the title as it is typed.
	onTitleChange,
	// Called with the short description as it is typed.
	onIntroChange,
}) => (
	<div className="post-editor-head">
		<PhotoPlaceholder
			media={photoPath ? { src: getMediaUrl(photoPath) } : undefined}
			name="online"
		/>
		{photoPath && (
			<span
				className="post-editor-head-shade"
				aria-hidden="true"
			/>
		)}
		{canEdit && (
			<Button
				variant="secondary"
				value={photoPath ? 'Andere foto' : 'Kies een foto'}
				icon="image"
				onClick={onPick}
			/>
		)}
		<div
			className="post-editor-head-words"
			data-colorset={photoPath ? 'dark' : undefined}
		>
			<textarea
				className="title is-h2 post-editor-field"
				aria-label="Titel"
				placeholder="Titel"
				rows={1}
				maxLength={150}
				value={title}
				readOnly={!canEdit}
				onChange={(change) => onTitleChange(change.target.value.replace(/\n/g, ' '))}
			/>
			<div className="post-editor-intro">
				<textarea
					className="body is-large post-editor-field"
					aria-label="Korte beschrijving"
					placeholder="Een korte beschrijving, op de kaart en onder de titel"
					rows={2}
					maxLength={INTRO_LIMIT}
					value={intro}
					readOnly={!canEdit}
					onChange={(change) => onIntroChange(change.target.value.replace(/\n/g, ' '))}
				/>
				<span className="body is-caption post-editor-count">{`${intro.length} / ${INTRO_LIMIT}`}</span>
			</div>
		</div>
	</div>
);

export default PostCoverHead;
