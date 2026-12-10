'use client';

import EventsOverview from '@/materials/dashboard/events/EventsOverview/EventsOverview';

import '@/materials/dashboard/events/events.scss';

// "Evenementen › Concepten", at /dashboard/evenementen/concepten/: the events still being planned. Only the event team
// sees this page (src/lib/dashboardModules.ts) and its rows (RLS on events).

const DraftEventsPage = () => <EventsOverview isDraftsOnly />;

export default DraftEventsPage;
