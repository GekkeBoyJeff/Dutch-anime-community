// The dialogs of the steps after editing ("Ter goedkeuring" or "Publiceren", and "Terugsturen"), and the word that goes
// with them.

import { useState } from 'react';

export const usePageStepDialogs = () => {
	const [message, setMessage] = useState('');
	const [isSendOpen, setIsSendOpen] = useState(false);
	const [isReturnOpen, setIsReturnOpen] = useState(false);

	// Once the database has answered a step, its dialog closes; after a step that went through, the word is emptied for
	// the next one.
	const handleStepAnswer = (hasWorked: boolean) => {
		setIsSendOpen(false);
		setIsReturnOpen(false);

		if (hasWorked) {
			setMessage('');
		}
	};

	return {
		message,
		setMessage,
		isSendOpen,
		openSend: () => setIsSendOpen(true),
		closeSend: () => setIsSendOpen(false),
		isReturnOpen,
		openReturn: () => {
			setMessage('');
			setIsReturnOpen(true);
		},
		closeReturn: () => setIsReturnOpen(false),
		handleStepAnswer,
	};
};
