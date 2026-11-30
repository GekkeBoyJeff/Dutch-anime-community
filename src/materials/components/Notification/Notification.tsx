'use client';

// Notification is the place where toasts appear: a short dark confirmation at the bottom centre of the screen, with
// "Ongedaan maken" when the action can be undone, or a warning when something went wrong. Place it once per page (the
// dashboard layout does); any code then shows a toast with notify().

// 'use client' makes this component also run in the browser: the list of toasts and their timers live there.

import { Toast } from '@base-ui/react/toast';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

// One toast.
export type NotificationItem = {
	// The short sentence that confirms what happened ("Gepubliceerd. Het staat op de site en in de agenda.").
	title: string;
	// 'done' for something that worked (a tick), 'error' for something that went wrong (a warning sign).
	// Defaults to 'done'.
	type?: 'done' | 'error';
	// Shows "Ongedaan maken" in the toast, and is called when it is pressed.
	onUndo?: () => void;
};

// The one list of toasts for the whole app. It lives outside React, so any code can add a toast with notify().
const notifications = Toast.createToastManager();

// How many toasts show at once; an older one makes room for a newer one.
const LIMIT = 3;

// How long a toast stays before it closes by itself, in milliseconds.
const TIMEOUT = 5000;

// Counts the toasts shown with notify(), to give each its own id.
let toastCount = 0;

// Shows a toast: `notify({ title: 'Opgeslagen.', onUndo: restore })`. Needs a <Notification /> on the page. Pressing
// "Ongedaan maken" undoes the action and closes the toast.
export const notify = (item: NotificationItem) => {
	toastCount += 1;
	const id = `toast-${toastCount}`;
	const undo = item.onUndo;

	notifications.add({
		id,
		title: item.title,
		type: item.type ?? 'done',
		actionProps: undo
			? {
				children: 'Ongedaan maken',
				onClick: () => {
					undo();
					notifications.close(id);
				},
			}
			: undefined,
	});
};

// The toasts themselves. A separate part, because reading the list needs the provider around it.
const NotificationList = () => {
	const { toasts } = Toast.useToastManager();

	return (
		<Toast.Portal>
			<Toast.Viewport className="notification">
				{toasts.map((toast) => (
					<Toast.Root
						key={toast.id}
						toast={toast}
						className={classNames('notification-toast', toast.type === 'error' && 'is-error')}
						data-colorset="white"
					>
						<Icon
							name={toast.type === 'error' ? 'warning' : 'success'}
							className="notification-icon"
						/>
						<Toast.Title className="notification-title" />
						<Toast.Action className="notification-undo" />
					</Toast.Root>
				))}
			</Toast.Viewport>
		</Toast.Portal>
	);
};

// Built on Base UI's Toast, which reads each toast out to screen readers and pauses the timer while you hover it.
const Notification = () => {
	return (
		<Toast.Provider
			toastManager={notifications}
			timeout={TIMEOUT}
			limit={LIMIT}
		>
			<NotificationList />
		</Toast.Provider>
	);
};

export default Notification;
