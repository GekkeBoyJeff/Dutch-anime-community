// What: the Dutch name of each kind of event, as a member reads it ("Meetup", "Con").
// Why: the dashboard's event lists, the plan form, "Geld" and the site's event rows all name the kind of an event; one
// list keeps the words the same everywhere.
// Use: EVENT_KIND_LABELS[event.kind] → "Meetup".

import type { Database } from '@/types/database.types';

type EventKind = Database['public']['Enums']['event_kind'];

export const EVENT_KIND_LABELS: Record<EventKind, string> = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
};
