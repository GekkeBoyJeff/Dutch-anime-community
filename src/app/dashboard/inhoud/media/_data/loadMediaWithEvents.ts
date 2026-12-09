// What: loads what "Inhoud › Media" shows: every photo of the media library, newest first, and the names of the events
// a photo can belong to, newest first, as one query.
// Why: the page shows a photo's event under it and lets you choose one, so it cannot show the library without the
// events. Both come from the lists Inhoud shares (mediaQuery, eventChoicesQuery), so they load once for every page.
// Use: const library = useQuery(mediaWithEventsQuery());

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { eventChoicesQuery } from '../../_data/loadEventChoices';
import { mediaQuery } from '../../_data/loadMedia';
import type { MediaRow } from '../../_data/loadMedia';

// Everything the page shows.
type MediaWithEvents = {
	media: MediaRow[];
	// The name of every event, by its id, newest first.
	events: Map<number, string>;
};

const loadMediaWithEvents = async (client: QueryClient): Promise<MediaWithEvents> => {
	const [media, events] = await Promise.all([
		client.fetchQuery(mediaQuery()),
		client.fetchQuery(eventChoicesQuery()),
	]);

	return {
		media,
		events: new Map(events.map((event) => [event.id, event.name])),
	};
};

// The page's data under the key ['content', 'media', 'with-events'], inside the library's key, so an upload, a change
// or a removal loads it again too.
export const mediaWithEventsQuery = () => queryOptions({
	queryKey: ['content', 'media', 'with-events'],
	queryFn: ({ client }) => loadMediaWithEvents(client),
});
