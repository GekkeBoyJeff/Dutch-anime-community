import { formatDate } from '@/lib/formatDates';
import Icon from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import IconFactList from '@/materials/components/IconFactList/IconFactList';
import type { IconFact } from '@/materials/components/IconFactList/IconFactList';
import type { EventOption } from '@/modules/content/components/PostSettings/PostSettings';
import { formatPartnerSite } from '@/modules/content/lib/formatPartnerSite';
import type { Tables } from '@/types/database.types';

type PostMetaProps = {
	// The post as it is in the editor.
	post: Tables<'posts'>;
	// The events a post can be about, to name its own.
	events: EventOption[];
	// The partner of a paid partnership, in the yellow tag; null when nobody pays.
	paidBy: string | null;
};

// The facts under the photo: the date the site fills in (or the date it was placed), the event and the partner.
const buildEditorFacts = (post: Tables<'posts'>, events: EventOption[], paidBy: string | null): IconFact[] => {
	const facts: IconFact[] = [
		post.published_at
			? {
				icon: 'calendar',
				value: `Geplaatst op ${formatDate(post.published_at, 'dayWithYear')}`,
			}
			: {
				icon: 'calendar',
				value: 'Geplaatst op',
				placeholder: 'publicatiedatum',
			},
	];
	const event = events.find((option) => option.id === post.event_id);

	if (event) {
		// Without its link: in the editor a click would leave the post.
		facts.push({
			icon: 'ticket',
			value: event.name,
			note: event.days,
		});
	}

	if (post.is_with_partner && post.partner_name && paidBy === null) {
		facts.push({
			icon: 'users',
			lead: 'Samen met',
			value: post.partner_name,
			note: post.partner_url ? formatPartnerSite(post.partner_url) : undefined,
		});
	}

	return facts;
};

/**
 * PostMeta is what stands under a post's photo in its editor, as on the site: the kind of post (with the yellow tag of
 * a paid partnership), Delen and the link in grey, and the facts with an icon: "Geplaatst op" with a grey box for the
 * date the site fills in, the event, and the partner it is with. Nothing here links: a click would leave the post.
 */
const PostMeta = ({
	post,
	events,
	paidBy,
}: PostMetaProps) => (
	<div className="post-editor-meta">
		<div className="post-editor-meta-top">
			<div className="post-editor-meta-tags">
				<Tag value={post.kind === 'thank_you' ? 'Bedankpost' : 'Nieuws'} />
				{paidBy !== null && (
					<p className="body is-caption post-editor-paid">
						{'In samenwerking met '}
						<span className="post-editor-paid-name">{paidBy || '…'}</span>
					</p>
				)}
			</div>
			<span
				className="body is-small post-editor-share"
				aria-hidden="true"
			>
				<Icon name="share" />
				Delen
				<Icon name="link" />
			</span>
		</div>
		<IconFactList items={buildEditorFacts(post, events, paidBy)} />
	</div>
);

export default PostMeta;
