'use client';

import EventsOverview from '@/modules/events/components/EventsOverview/EventsOverview';

/**
 * DraftEventsPage is "Evenementen › Concepten", at /dashboard/evenementen/concepten/: the events still being planned.
 * Only the event team sees this page (src/lib/dashboardModules.js) and its rows (RLS on events).
 */
const DraftEventsPage = () => <EventsOverview isDraftsOnly />;

export default DraftEventsPage;
