// PostAuthor is "Geschreven door" under a post in its editor, with the face of who wrote it; the site fills it in when
// the post is published.

import type { Person } from '@/data/loadPeople';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';

export type PostAuthorProps = {
	// Who wrote the post: until it is published, the signed-in member. Defaults to none.
	author?: Person;
};

const PostAuthor = ({
	author,
}: PostAuthorProps) => {
	return (
		<footer className="post-editor-author">
			<Avatar
				src={author?.avatarUrl}
				size={40}
			/>
			<p className="post-editor-author-text">
				<Title
					text={`Geschreven door ${author?.name ?? ''}`}
					size={4}
					element="span"
				/>
				<span className="body is-small">Redacteur</span>
			</p>
			<span className="body is-small post-editor-author-note">
				<Icon name="lock" />
				Vult de site zelf in
			</span>
		</footer>
	);
};

export default PostAuthor;
