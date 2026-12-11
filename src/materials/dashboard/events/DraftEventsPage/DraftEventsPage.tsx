'use client';

// DraftEventsPage is "Evenementen › Concepten", at /dashboard/evenementen/concepten/: the events still being planned.
// Only the event team sees this page (src/lib/dashboardModules.ts) and its rows (RLS on events).

import EventsOverview from '@/materials/dashboard/events/EventsOverview/EventsOverview';

const DraftEventsPage = () => <EventsOverview isDraftsOnly />;

export default DraftEventsPage;
