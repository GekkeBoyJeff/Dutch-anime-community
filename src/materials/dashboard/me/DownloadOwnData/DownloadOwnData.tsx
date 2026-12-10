import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';

// "Download wat we van je hebben" under "Jij › Gegevens": the row that opens the dialog, and the dialog that asks
// before the page makes the file and puts it in your downloads (downloadOwnData).

type DownloadOwnDataProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
};

const DownloadOwnData = ({
	open,
	onOpenChange,
	onConfirm,
}: DownloadOwnDataProps) => {
	const handleOpen = () => onOpenChange(true);

	return (
		<>
			<ListItem
				title="Download wat we van je hebben"
				sub="Een bestand met je kaart, je gegevens en je meldingen"
				icon="download"
				trailingIcon="arrow-right"
				onClick={handleOpen}
			/>
			<Modal
				open={open}
				title="Je gegevens downloaden"
				text="Je krijgt een bestand met je kaart, je gegevens en je meldingen. Het staat meteen in je downloads."
				confirmLabel="Downloaden"
				confirmIcon="download"
				onConfirm={onConfirm}
				onClose={() => onOpenChange(false)}
			/>
		</>
	);
};

export default DownloadOwnData;
