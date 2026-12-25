// What: the addresses of "Berichten": the forms of the site, the mail, the mailboxes and the closing under every
// answer. One form or conversation opens on the same page with ?id=, a new mail with ?nieuw.
// Why: the menu, its counts, Start, the notification settings and the pages themselves link to or check the same
// places, so each address is written once. The database writes these addresses into its notifications as well, in the
// same shape: a conversation's (private.notify_mail_readers(): MAIL_URL with ?id=, the form's for the conversation of
// a form) and a new form's (private.notify_new_form(): FORMS_URL with ?id=).
// Use: <Button url={FORMS_URL} />, isClosedToViewer(dashboard, MAIL_URL), `${FORMS_URL}?id=${form.id}`

// "Berichten › Formulieren": what visitors sent through the contact form of the site. Berichten opens on it.
export const FORMS_URL = '/dashboard/berichten/';

// "Berichten › Mail": the mailboxes of DAC as chats.
export const MAIL_URL = '/dashboard/berichten/mail/';

// The search parameter of "Nieuwe mail" in Mail, and its address: a new mail open in the place of the conversation.
export const NEW_MAIL_PARAM = 'nieuw';
export const NEW_MAIL_URL = `${MAIL_URL}?${NEW_MAIL_PARAM}`;

// "Berichten › Mailboxen": who holds each mailbox, for the web developers alone.
export const MAILBOXES_URL = '/dashboard/berichten/mailboxen/';

// "Berichten › Afsluiting": the closing under every answer, DAC's and the member's own.
export const CLOSING_URL = '/dashboard/berichten/afsluiting/';
