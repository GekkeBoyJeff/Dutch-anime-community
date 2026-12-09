// What: marks what the address opens (?id=) as read, once per opening, through the page's own save.
// Why: "Formulieren" and "Mail" both mark a form or a conversation you open as read, so its dot goes. An effect on the
// opened id, because it also opens from the address (a notification, Start) without a click on the page; one marked
// unread again stays unread while it stays open.
// Use: useMarkReadOnOpen(openedFromUrl?.id, isOpenedUnread, markFormRead);

'use client';

import { useEffect, useRef } from 'react';

export const useMarkReadOnOpen = (openedId: number | undefined, isUnread: boolean, markRead: (id: number) => void) => {
	// The id whose opening was handled.
	const handledOpenedId = useRef<number>(undefined);

	useEffect(() => {
		if (openedId === undefined) {
			handledOpenedId.current = undefined;
			return;
		}

		if (handledOpenedId.current === openedId) {
			return;
		}

		handledOpenedId.current = openedId;

		if (isUnread) {
			markRead(openedId);
		}
	}, [openedId, isUnread, markRead]);
};
