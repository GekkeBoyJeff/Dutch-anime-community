// DownloadOwnData is the row that downloads what DAC keeps about you, under "Jij › Gegevens" and "Jij › Overzicht", with
// the dialog it opens, which asks before it makes the file and puts it in your downloads (downloadOwnData).

import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { notify } from '@/lib/notify';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import { downloadOwnData } from '@/modules/me/data/account';

export type DownloadOwnDataProps = {
	// The row's title: 'Download wat we van je hebben'.
	title: string;
	// One line under the title, about what the file holds. Defaults to none.
	sub?: string;
};

const DownloadOwnData = ({
	title,
	sub,
}: DownloadOwnDataProps) => {
	const { own } = useDashboard();
	const [isOpen, setIsOpen] = useState(false);

	// Makes the file and closes the dialog; when that fails the dialog stays open and a toast says so.
	const handleDownload = async () => {
		try {
			await downloadOwnData(own.id);
			setIsOpen(false);
		} catch {
			notify({
				type: 'error',
				title: 'Het bestand is niet gemaakt. Probeer het nog eens.',
			});
		}
	};

	return (
		<>
			<ListItem
				title={title}
				sub={sub}
				icon="download"
				trailingIcon="chevron-right"
				onClick={() => setIsOpen(true)}
			/>
			<Modal
				open={isOpen}
				title="Je gegevens downloaden"
				text="Je krijgt een bestand met je kaart, je gegevens en je meldingen. Het staat meteen in je downloads."
				confirmLabel="Downloaden"
				confirmIcon="download"
				onConfirm={handleDownload}
				onClose={() => setIsOpen(false)}
			/>
		</>
	);
};

export default DownloadOwnData;
