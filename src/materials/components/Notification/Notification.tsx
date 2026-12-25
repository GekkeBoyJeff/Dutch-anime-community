'use client';

// 'use client' makes this component also run in the browser: the list of toasts and their timers live there.

import { Toast } from '@base-ui/react/toast';

import { classNames } from '@/lib/classNames';
import { toastManager } from '@/lib/notify';
import Icon from '@/materials/basics/Icon/Icon';

// How many toasts show at once; an older one makes room for a newer one.
const LIMIT = 3;

// How long a toast stays before it closes by itself, in milliseconds.
const TIMEOUT = 5000;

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
						<Icon name={toast.type === 'error' ? 'warning' : 'success'} />
						<Toast.Title className="notification-title" />
						<Toast.Action className="notification-undo" />
					</Toast.Root>
				))}
			</Toast.Viewport>
		</Toast.Portal>
	);
};

/**
 * Notification is the place where toasts appear: a short dark confirmation at the bottom centre of the screen, with
 * "Ongedaan maken" when the action can be undone, or a warning when something went wrong. In the dashboard's frame it
 * stands above the card of the tab bar and a button that floats there, never over them (--tab-bar-room and
 * --tab-bar-floating-room, which DashboardMenu.scss sets on body). Place it once per page (the dashboard layout
 * does); any code then shows a toast with notify() from src/lib/notify.ts. Its view-transition name keeps the toasts
 * above the page while a view transition runs, which the browser otherwise draws over everything.
 *
 * Built on Base UI's Toast, which reads each toast out to screen readers and pauses the timer while you hover it.
 */
const Notification = () => {
	return (
		<Toast.Provider
			toastManager={toastManager}
			timeout={TIMEOUT}
			limit={LIMIT}
		>
			<NotificationList />
		</Toast.Provider>
	);
};

export default Notification;
