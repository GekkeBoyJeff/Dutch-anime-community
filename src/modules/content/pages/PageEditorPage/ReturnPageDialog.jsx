import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

/**
 * "Terugsturen naar `<naam>`": the web developer sends a version back with a word on why; the page stays as it was.
 */
const ReturnPageDialog = ({
	// Whether the dialog is open.
	open,
	// The first name of who sent the version.
	senderName,
	// The word on why, as typed.
	message,
	// Called with the word as it is typed.
	onMessageChange,
	// Called when it closes.
	onClose,
	// Called by "Terugsturen".
	onConfirm,
}) => {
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
					onValueChange={onMessageChange}
				/>
			</Field>
		</Modal>
	);
};

export default ReturnPageDialog;
