// What: whether mail-sync skips a mailbox for now, because signing in to it failed: its paused_until lies ahead.
// Why: "Berichten › Mail" warns about such a mailbox and "Berichten › Mailboxen" says signing in to it fails, and both
// must read paused_until the same way, as the count beside "Mailboxen" asks the database
// (src/modules/dashboard/data/menuCounts.ts).
// Use: const pausedMailboxes = mailboxes.filter(isMailboxPaused);

// A mailbox with the moment until which mail-sync skips it; null while it does not.
type PausableMailbox = {
	paused_until: string | null;
};

export const isMailboxPaused = (mailbox: PausableMailbox): boolean => mailbox.paused_until !== null && new Date(mailbox.paused_until) > new Date();
