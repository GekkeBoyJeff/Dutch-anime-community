import { formatDate } from '@/lib/formatDates';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import { getPostStep } from '@/modules/content/pages/PostPage/getPostStep';
import type { Tables } from '@/types/database.types';

type PostStatusCardProps = {
	// The post as it is in the editor.
	post: Tables<'posts'>;
};

// The sentence under the step: when it was saved and what publishing does, since when it is on the site, or why not.
const describePostStep = (post: Tables<'posts'>): string => {
	if (post.status === 'published') {
		return post.published_at ? `Op de site sinds ${formatDate(post.published_at, 'day')}.` : 'Op de site.';
	}

	if (post.status === 'ended') {
		return 'De laatste dag is voorbij, dus hij staat niet meer op de site.';
	}

	return `Opgeslagen om ${formatDate(post.updated_at, 'time')}. Na Publiceren staat hij op de site, en zet de site de datum boven de tekst.`;
};

/**
 * PostStatusCard is "Status", first beside a post in its editor: whether the post is a draft, on the site or offline,
 * as a tag with a dot, and one sentence about what that means.
 */
const PostStatusCard = ({ post }: PostStatusCardProps) => (
	<Card
		variant="filled"
		title="Status"
	>
		<Tag {...getPostStep(post)} />
		<p className="body is-small post-settings-hint">{describePostStep(post)}</p>
	</Card>
);

export default PostStatusCard;
