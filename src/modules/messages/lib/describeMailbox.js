// A mailbox of "Berichten": its short name, the one the answers to forms go out from, and whether mail-sync skips it.

// The short name of a mailbox: its address up to and with the @ ("info@" for info@dutchanimecommunity.nl). The list of
// "Mail", the line under an answer and the answer field all name a mailbox this way, and must read the same.
export const formatMailboxName = (address: string): string => `${address.split('@')[0]}@`;

// The mailbox every answer to a form of the site goes out from. "Afsluiting" shows it as the sender in its example of a
// mail, and "Mailboxen" says beside it that the answers to forms go out from there; the database sends every answer to
// a form from this address too (reply_to_message()).
export const FORMS_MAILBOX_ADDRESS = 'contact@dutchanimecommunity.nl';

// A mailbox with the moment until which mail-sync skips it; null while it does not.
type PausableMailbox = {
	paused_until: string | null;
};

// Whether mail-sync skips a mailbox for now, because signing in to it failed: its paused_until lies ahead.
// "Berichten › Mail" warns about such a mailbox and "Berichten › Mailboxen" says signing in to it fails, and both must
// read paused_until the same way, as the count beside "Mailboxen" asks the database
// (src/modules/dashboard/data/menuCounts.ts).
export const isMailboxPaused = (mailbox: PausableMailbox): boolean => mailbox.paused_until !== null && new Date(mailbox.paused_until) > new Date();
