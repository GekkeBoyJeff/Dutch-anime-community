import { notify } from '@/lib/notify';

import Notification from './Notification';

const meta = {
	title: 'Components/Notification',
	component: Notification,
	parameters: {
		layout: 'fullscreen',
		docs: {
			// A toast floats at the bottom of the screen, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 200,
			},
		},
	},
};

export default meta;

// A toast shows only through notify(), so each story calls it once the component is on the page.
export const Default = {
	play: () => {
		notify({
			title: 'Opgeslagen als concept. Alleen het event-team ziet het.',
			// Pressing "Ongedaan maken" in the story only closes the toast.
			onUndo: () => {},
		});
	},
};

export const Failed = {
	play: () => {
		notify({
			title: 'Publiceren is mislukt. De site is niet veranderd.',
			type: 'error',
		});
	},
};
