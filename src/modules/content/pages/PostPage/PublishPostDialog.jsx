import { useRouter } from 'next/navigation';

import { getSiteHost } from '@/lib/buildSiteUrl';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { buildPostSitePath, POSTS_URL } from '@/lib/urls/buildContentUrls';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import type { PartnershipDraft } from '@/modules/content/data/posts';
import { usePublishPost } from '@/modules/content/data/posts';
import type { Tables } from '@/types/database.types';

// What the publish dialog of a post says: where the post appears, and for a paid partnership until when and where the
// money is, so nobody is surprised by where it stands.
const formatPostPublishText = (post: Tables<'posts'>, partnership: PartnershipDraft | null): string => {
	if (partnership === null) {
		return `Komt op Nieuws en in het blok Nieuws op Home. Boven de tekst komt “Geplaatst op” met de datum van vandaag.`;
	}

	const lastDay = partnership.liveUntil ? formatDate(partnership.liveUntil, 'weekdayShortDay') : '…';

	return `Komt op Nieuws en in het blok Nieuws op Home, met “In samenwerking met ${post.partner_name ?? ''}”, tot en met ${lastDay}. Boven de tekst komt “Geplaatst op” met de datum van vandaag. De ${formatEuros(partnership.amountCents)} staat bij Geld › Inkomsten.`;
};

export type PublishPostDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The post as it is in the editor.
	post: Tables<'posts'>;
	// The paid partnership, or null when it is off.
	partnership: PartnershipDraft | null;
	// Saves what still waits (usePostAutosave), because publishing reads the post as it is saved.
	flush: () => Promise<boolean>;
	// Called when it closes.
	onClose: () => void;
};

/**
 * PublishPostDialog is "`<titel>` publiceren?": what publishing does, with the post's title and its address on the
 * site. "Publiceren" saves what still waits, publishes the post under that address, and goes back to the posts.
 */
const PublishPostDialog = ({
	open,
	post,
	partnership,
	flush,
	onClose,
}: PublishPostDialogProps) => {
	const router = useRouter();
	const publish = usePublishPost();
	const slug = post.slug ?? makeAddressPart(post.title);

	// While the post is being published the dialog stays open: closed and opened again, "Publiceren" would publish it a
	// second time.
	const handleClose = () => {
		if (!publish.isPending) {
			onClose();
		}
	};

	const handlePublish = async () => {
		await flush();
		publish.mutate({
			postId: post.id,
			slug,
		}, {
			onSuccess: () => router.push(POSTS_URL),
		});
	};

	return (
		<Modal
			open={open}
			onClose={handleClose}
			title={`${post.title} publiceren?`}
			text={formatPostPublishText(post, partnership)}
			confirmLabel="Publiceren"
			isConfirmPending={publish.isPending}
			onConfirm={handlePublish}
			className="post-publish"
		>
			<p className="post-publish-page">
				<Title
					value={post.title}
					size={4}
					element="span"
				/>
				<span className="body is-small">{`${getSiteHost()}${buildPostSitePath(slug)}`}</span>
			</p>
		</Modal>
	);
};

export default PublishPostDialog;
