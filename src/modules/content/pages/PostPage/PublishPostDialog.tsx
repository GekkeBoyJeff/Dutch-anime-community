import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';

export type PublishPostDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The post's title, in the question and in the card of the post.
	title: string;
	// Where the post appears, and for a paid partnership until when and where the money is.
	text: string;
	// The post's address on the site.
	address: string;
	// Whether the post is being published.
	isPending: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called by "Publiceren".
	onConfirm: () => void;
};

/**
 * PublishPostDialog is "`<titel>` publiceren?": what publishing does, with the post's title and its address on the
 * site.
 */
const PublishPostDialog = ({
	open,
	title,
	text,
	address,
	isPending,
	onClose,
	onConfirm,
}: PublishPostDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`${title} publiceren?`}
			text={text}
			confirmLabel="Publiceren"
			isConfirmPending={isPending}
			onConfirm={onConfirm}
			className="post-publish"
		>
			<p className="post-publish-page">
				<Title
					value={title}
					size={4}
					element="span"
				/>
				<span className="body is-small">{address}</span>
			</p>
		</Modal>
	);
};

export default PublishPostDialog;
