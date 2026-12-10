// What: shows a toast, a short line at the bottom of the screen that confirms what happened ("Opgeslagen.") or says that
// something went wrong, with "Ongedaan maken" when the action can be undone.
// Why: any code may show a toast, also a save hook or a helper that is not a component, so the list of toasts lives
// here, outside React. The component Notification shows that list; the dashboard's layout places it once.
// Use: notify({ title: 'Opgeslagen.', onUndo: restore }), or notify({ title: 'Opslaan lukte niet.', type: 'error' })

import { Toast } from '@base-ui/react/toast';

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

// The one list of toasts for the whole app, which Notification reads.
export const toastManager = Toast.createToastManager();

// Counts the toasts shown with notify(), to give each its own id.
let toastCount = 0;

// Pressing "Ongedaan maken" undoes the action and closes the toast.
export const notify = (item: NotificationItem) => {
	toastCount += 1;
	const id = `toast-${toastCount}`;
	const undo = item.onUndo;

	toastManager.add({
		id,
		title: item.title,
		type: item.type ?? 'done',
		actionProps: undo
			? {
				children: 'Ongedaan maken',
				onClick: () => {
					undo();
					toastManager.close(id);
				},
			}
			: undefined,
	});
};
