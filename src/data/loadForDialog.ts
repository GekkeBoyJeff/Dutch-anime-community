import { notify } from '@/lib/notify';

// Loads what a dialog opens with, in the click that opens it, and hands it to `open`. When loading fails, the dialog
// stays closed and a toast says `failure`.
export const loadForDialog = async <TLoaded>(load: () => Promise<TLoaded>, open: (loaded: TLoaded) => void, failure: string) => {
	try {
		open(await load());
	} catch {
		notify({
			type: 'error',
			title: failure,
		});
	}
};
