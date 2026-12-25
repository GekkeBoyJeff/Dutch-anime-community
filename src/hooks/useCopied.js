// What: copies a text to the clipboard and says for a moment that it did (isCopied), so a button can show it.
// Why: copying gives no sign of its own; CopyLink in the dashboard and the share links of a post confirm it the same way.
// Use: const { isCopied, copy } = useCopied(); <Button icon={isCopied ? 'check' : 'copy'} onClick={() => copy(url)} />

import { useEffect, useState } from 'react';

// How long isCopied stays on before the button is ready to copy again, in milliseconds.
const COPIED_SHOWN = 2000;

export const useCopied = () => {
	const [isCopied, setIsCopied] = useState(false);

	useEffect(() => {
		if (!isCopied) {
			return;
		}

		const timer = window.setTimeout(() => setIsCopied(false), COPIED_SHOWN);

		return () => window.clearTimeout(timer);
	}, [isCopied]);

	const copy = async (text: string) => {
		await navigator.clipboard.writeText(text);
		setIsCopied(true);
	};

	return {
		isCopied,
		copy,
	};
};
