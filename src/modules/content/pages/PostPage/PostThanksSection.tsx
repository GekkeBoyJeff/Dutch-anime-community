import type { Person } from '@/data/loadPeople';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import type { ArticleFigure } from '@/modules/content/components/Article/Article';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import type { Tables, TablesUpdate } from '@/types/database.types';

import PostThanksNames from './PostThanksNames';

export type PostThanksSectionProps = {
	// The thank-you post as it is in the editor.
	post: Tables<'posts'>;
	// The name of its event, or "het evenement" while none is chosen.
	eventName: string;
	// The staff of its event, for their faces.
	staff: Person[];
	// Whether the photos and names can be changed.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
	// Called by "Foto toevoegen".
	onAddPhoto: () => void;
};

// The widest a photo of the event is drawn: a small tile, so many photos load quickly.
const THUMBNAIL_SIZE = 96;

/**
 * PostThanksSection is what a thank-you post takes from its event, under its text in its editor: the figures, the
 * photos and the staff, each part that is switched off as a line that says so.
 */
const PostThanksSection = ({
	post,
	eventName,
	staff,
	canEdit,
	onChange,
	onAddPhoto,
}: PostThanksSectionProps) => {
	const figures = post.figures as ArticleFigure[];

	return (
		<section
			className="post-editor-thanks"
			data-colorset="light"
			aria-label="Van het evenement"
		>
			{post.show_figures && (
				<div className="post-editor-thanks-part">
					<p className="body is-small post-editor-thanks-label">
						<strong className="post-editor-thanks-emphasis">De cijfers</strong>
						{` uit ${eventName} · Na afloop`}
					</p>
					<Columns>
						{figures.map((figure) => (
							<Column
								key={figure.label}
								span={4}
							>
								<p className="post-editor-figure">
									<Title
										value={figure.value}
										size={3}
										element="span"
									/>
									<span className="body is-caption">{figure.label}</span>
								</p>
							</Column>
						))}
					</Columns>
				</div>
			)}

			{!post.show_figures && (
				<p className="body is-small post-editor-thanks-off">
					<Icon name="eye" />
					<strong className="post-editor-thanks-emphasis">De cijfers staan uit</strong>
					<span>· ze komen niet op de post</span>
				</p>
			)}

			{post.show_photos && (
				<div className="post-editor-thanks-part">
					<p className="body is-small post-editor-thanks-label">
						<strong className="post-editor-thanks-emphasis">Foto’s</strong>
						{post.photo_paths.length === 0 ? ' nog geen van dit evenement in Media' : ' uit Media'}
					</p>
					<ul className="post-editor-thanks-photos">
						{post.photo_paths.map((path) => (
							<li
								key={path}
								className="post-editor-thanks-photo"
							>
								<Media
									src={getMediaUrl(path)}
									alt=""
									size={THUMBNAIL_SIZE}
									ratio="4by3"
								/>
							</li>
						))}
						{canEdit && (
							<li>
								<Interactive
									icon="plus"
									value="Foto toevoegen"
									onClick={onAddPhoto}
								/>
							</li>
						)}
					</ul>
				</div>
			)}

			{post.show_thanks && (
				<PostThanksNames
					post={post}
					staff={staff}
					canEdit={canEdit}
					onChange={onChange}
				/>
			)}
		</section>
	);
};

export default PostThanksSection;
