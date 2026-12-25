import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { buildPostUrl } from '@/lib/urls/buildContentUrls';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import { useAddPost } from '@/modules/content/data/posts';
import type { Enums } from '@/types/database.types';

export type NewPostDialogProps = {
	// Whether the dialog is open. Each time it opens, "Nieuws" is chosen.
	open: boolean;
	// Called when it closes.
	onClose: () => void;
};

/**
 * NewPostDialog is "Nieuwe post": it asks for the kind first, "Nieuws" (from DAC or with a partner, chosen in the post)
 * or a "Bedankpost" after an event, with under the two how a post is written. "Verder" adds the post and opens its
 * editor.
 */
const NewPostDialog = ({
	open,
	onClose,
}: NewPostDialogProps) => {
	const router = useRouter();
	const addPost = useAddPost();
	const [kind, setKind] = useState<Enums<'post_kind'>>('news');
	const [wasOpen, setWasOpen] = useState(open);

	// Each time the dialog opens, "Nieuws" is chosen. Setting state during the render, when `open` changed, is React's way
	// to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (open) {
			setKind('news');
		}
	}

	// While the post is being made the dialog stays open: closed and opened again, "Verder" would make a second one.
	const handleClose = () => {
		if (!addPost.isPending) {
			onClose();
		}
	};

	const handleAddPost = () => addPost.mutate(kind, {
		onSuccess: (postId) => router.push(buildPostUrl(postId)),
	});

	return (
		<Modal
			open={open}
			onClose={handleClose}
			title="Nieuwe post"
			confirmLabel="Verder"
			isConfirmPending={addPost.isPending}
			onConfirm={handleAddPost}
		>
			<RadioGroup
				variant="card"
				columns={2}
				ariaLabel="Soort post"
				value={kind}
				onValueChange={(value) => setKind(value as Enums<'post_kind'>)}
				items={[
					{
						value: 'news',
						label: 'Nieuws',
						description: 'Van DAC, of samen met een partner',
						icon: 'file',
					},
					{
						value: 'thank_you',
						label: 'Bedankpost',
						description: 'Na een evenement, met de cijfers en de staff',
						icon: 'heart-filled',
					},
				]}
			/>
			<Hint text="Je schrijft de post zoals hij op de site komt: de foto, de titel, de korte beschrijving en de tekst, in die volgorde. Of hij van DAC is of met een partner, en of die ervoor betaalt, kies je naast de post." />
		</Modal>
	);
};

export default NewPostDialog;
