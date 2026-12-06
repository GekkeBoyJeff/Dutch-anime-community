import EventsOverview from '../EventsOverview';

import '../evenementen.scss';

// "Evenementen › Concepten", at /dashboard/evenementen/concepten/: the events still being planned. Only the event team
// sees this page (src/lib/dashboardModules.ts) and its rows (RLS on events).

const DraftEventsPage = () => <EventsOverview isConceptsOnly />;

export default DraftEventsPage;
