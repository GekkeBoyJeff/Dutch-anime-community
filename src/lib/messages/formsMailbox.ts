// What: the mailbox every answer to a form of the site goes out from.
// Why: "Formulieren" names it above the answer field, and "Mailboxen" says beside it that the answers to forms go out
// from there; the database sends every answer to a form from this address too (reply_to_message()).
// Use: mailbox.address === FORMS_MAILBOX_ADDRESS

export const FORMS_MAILBOX_ADDRESS = 'contact@dutchanimecommunity.nl';
