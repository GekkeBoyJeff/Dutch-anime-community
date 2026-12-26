// What: the address of "Meldingen", the signed-in member's notifications as a page of their own, and of the app
// "Melding versturen", with which the Oyabun sends one.
// Why: the bell on a phone and a tablet leads there, a push without a link opens it, and the menu's map knows both, so
// each address is written once. Which kinds come as a push is a page of "Jij" (`src/lib/urls/buildOwnUrls.js`).
// Use: <Button url={NOTIFICATIONS_URL} />

// The notifications as a page of their own, where the bell on a phone and a tablet leads; a computer opens them in a
// panel beside the menu. The page belongs to no module, so everyone may open it.
export const NOTIFICATIONS_URL = '/dashboard/meldingen/';

// "Melding versturen", an app of Apps for the Oyabun alone: a notification with their own words to everyone or to
// chosen roles.
export const SEND_ANNOUNCEMENT_URL = '/dashboard/apps/melding-versturen/';
