import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

type ReturnPageDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The first name of who sent the version.
	senderName: string;
	// The word on why, as typed.
	message: string;
	// Called with the word as it is typed.
	onMessageChange: (message: string) => void;
	// Called when it closes.
	onClose: () => void;
	// Called by "Terugsturen".
	onConfirm: () => void;
};

/**
 * "Terugsturen naar `<naam>`": the web developer sends a version back with a word on why; the page stays as it was.
 */
const ReturnPageDialog = ({
	open,
	senderName,
	message,
	onMessageChange,
	onClose,
	onConfirm,
}: ReturnPageDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`Terugsturen naar ${senderName}`}
			text={`${senderName} krijgt een melding. De pagina blijft zoals hij was.`}
			confirmLabel="Terugsturen"
			isConfirmDisabled={!message.trim()}
			onConfirm={onConfirm}
		>
			<Field label={`Bericht aan ${senderName}`}>
				<TextArea
					rows={3}
					maxLength={1000}
					value={message}
					onChange={(change) => onMessageChange(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

export default ReturnPageDialog;
