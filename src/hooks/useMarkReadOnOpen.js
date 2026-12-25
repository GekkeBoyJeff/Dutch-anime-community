// What: marks what the address opens (?id=) as read, once per opening, through the page's own save.
// Why: "Formulieren" and "Mail" both mark a form or a conversation you open as read, so its dot goes, and an event's
// page the notifications about it for a member, so the dot on "Evenementen" goes. An effect on the opened id, because
// it also opens from the address (a notification, Start) without a click on the page; one marked unread again stays
// unread while it stays open. Whether to mark it is the page's to say: a form or a conversation only while it is
// unread, an event for every member.
// Use: useMarkReadOnOpen(openedFromUrl?.id, isOpenedUnread, markFormRead);

import { useEffect, useRef } from 'react';

export const useMarkReadOnOpen = (openedId: number | undefined, shouldMark: boolean, markRead: (id: number) => void) => {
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

		if (shouldMark) {
			markRead(openedId);
		}
	}, [openedId, shouldMark, markRead]);
};
