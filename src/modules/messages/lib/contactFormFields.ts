// What: the fields a contact form of the site sends on their own (name, e-mail, Discord name, topic, subject, message),
// and the labels of the questions an editor added beside them.
// Why: the form sends every other field in its list of extra fields, and "Berichten › Formulieren" compares those
// questions with the ones a message was sent with, to tell a form that changed since; both must read the same list.
// Use: isOwnFormField(field.name); listAddedQuestions(form.fields)

import type { ContactFormField } from '@/materials/contentBlocks/ContactForm/ContactForm';

// The fields submit_form_message() takes on their own.
const OWN_FORM_FIELDS = ['name', 'email', 'discord_handle', 'topic', 'subject', 'message'];

// Whether a field of the form is sent on its own rather than in the list of extra fields.
export const isOwnFormField = (name: string): boolean => OWN_FORM_FIELDS.includes(name);

// The labels of the questions an editor added to a form, in its order.
export const listAddedQuestions = (fields: ContactFormField[]): string[] => fields
	.filter((field) => !isOwnFormField(field.name))
	.map((field) => field.label);
