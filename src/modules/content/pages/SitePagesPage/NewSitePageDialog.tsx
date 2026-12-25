import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { hasErrorCode } from '@/data/hasErrorCode';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { buildPageEditorUrl } from '@/lib/urls/buildContentUrls';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { useAddSitePage } from '@/modules/content/data/sitePages';
import { findPathProblem } from '@/modules/content/lib/findPathProblem';

// The address typed in "Nieuwe pagina", tidied part by part: no dash at the end of a part, no empty part.
const tidyPagePath = (address: string): string => {
	const parts = address.split('/').map(makeAddressPart);
	const filledParts = parts.filter(Boolean);

	return `/${filledParts.join('/')}`;
};

export type NewSitePageDialogProps = {
	// Whether the dialog is open. Each time it opens, it starts empty.
	open: boolean;
	// The addresses of the pages there are, which the new page cannot take.
	takenPaths: string[];
	// Called when it closes.
	onClose: () => void;
};

/**
 * NewSitePageDialog is "Nieuwe pagina": a title, and an address that follows the title until it is changed. "Maken"
 * adds the page and opens it in the editor; why a page was not made shows under the address.
 */
const NewSitePageDialog = ({
	open,
	takenPaths,
	onClose,
}: NewSitePageDialogProps) => {
	const router = useRouter();
	const addPage = useAddSitePage();
	const [title, setTitle] = useState('');
	const [address, setAddress] = useState('');
	const [isAddressTouched, setIsAddressTouched] = useState(false);
	// Why the page was not made, after "Maken".
	const [error, setError] = useState<string>();
	const [wasOpen, setWasOpen] = useState(open);
	const path = tidyPagePath(address);
	const pathProblem = address ? findPathProblem(path, takenPaths) : undefined;

	// Each time the dialog opens it starts empty. Setting state during the render, when `open` changed, is React's way to
	// follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (open) {
			setTitle('');
			setAddress('');
			setIsAddressTouched(false);
			setError(undefined);
		}
	}

	// While the page is being made the dialog stays open: closed and opened again, it would show "Maken" as busy and
	// leave for the editor once that page is made.
	const handleClose = () => {
		if (!addPage.isPending) {
			onClose();
		}
	};

	// Once the page is added, the editor opens it.
	const handleCreate = () => addPage.mutate({
		title: title.trim(),
		path,
	}, {
		onSuccess: (pageId) => router.push(buildPageEditorUrl(pageId)),
		// 23505: the address is taken; anything else is a refusal or a bad address.
		onError: (failed) => setError(hasErrorCode(failed, '23505') ? 'Dit adres bestaat al.' : 'De pagina is niet gemaakt. Kijk het adres na.'),
	});

	// The address follows the title until it is changed by hand.
	const handleTitleChange = (typed: string) => {
		setTitle(typed);
		setError(undefined);

		if (!isAddressTouched) {
			setAddress(makeAddressPart(typed));
		}
	};

	const handleAddressChange = (typed: string) => {
		setIsAddressTouched(true);
		setError(undefined);
		setAddress(typed);
	};

	return (
		<Modal
			open={open}
			onClose={handleClose}
			title="Nieuwe pagina"
			confirmLabel="Maken"
			isConfirmDisabled={!title.trim() || !address || pathProblem !== undefined}
			isConfirmPending={addPage.isPending}
			onConfirm={handleCreate}
			className="site-pages-form"
		>
			<Field label="Titel">
				<TextInput
					value={title}
					maxLength={100}
					onValueChange={handleTitleChange}
				/>
			</Field>
			<Field
				label="Adres"
				description="Volgt de titel; je kunt het aanpassen. Met een / maak je een pagina onder een andere, zoals over-dac/geschiedenis."
				error={error ?? pathProblem}
				isInvalid={Boolean(error ?? pathProblem)}
			>
				<TextInput
					prefix={`${getSiteHost()}/`}
					className="site-pages-form-address"
					value={address}
					// While typing a hyphen or a slash may still end the address; the ends are tidied when it is made.
					onValueChange={(value) => handleAddressChange(value.toLowerCase().replace(/[^a-z0-9/-]/g, '-'))}
				/>
			</Field>
		</Modal>
	);
};

export default NewSitePageDialog;
