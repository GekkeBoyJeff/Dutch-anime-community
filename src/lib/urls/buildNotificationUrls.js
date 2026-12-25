// What: the address of "Meldingen", the signed-in member's notifications as a page of their own.
// Why: the bell on a phone and a tablet leads there, and the menu's map knows it, so the address is written once. Which
// kinds come as a push is a page of "Jij" (`src/lib/urls/buildOwnUrls.js`).
// Use: <Button url={NOTIFICATIONS_URL} />

// The notifications as a page of their own, where the bell on a phone and a tablet leads; a computer opens them in a
// panel beside the menu. The page belongs to no module, so everyone may open it.
export const NOTIFICATIONS_URL = '/dashboard/meldingen/';
