// Each kind of notification the database knows (the enum notification_kind), with its icon under the bell and, when a
// member may switch it off, its switch on "Jij › Meldingen"; a new kind is a migration and a row here.

import { FORMS_URL, MAIL_URL } from '@/lib/urls/buildMessageUrls';

// In the order of the switches on "Jij › Meldingen".
// icon: The icon before a notification, after what it is about.
// setting: Its switch on "Jij › Meldingen". Defaults to none: a member cannot switch it off.
//   url: The page the notifications are about: only who may open it can get them, so only they see the switch. Defaults
//     to none: everyone gets them.
export const NOTIFICATION_KINDS = {
	events: {
		icon: 'calendar',
		setting: { label: 'Evenementen', description: 'Nieuwe meetups en cons' },
	},
	reminders: {
		icon: 'clock',
		setting: { label: 'Herinneringen', description: 'De dag voor een evenement' },
	},
	waitlist: {
		icon: 'users',
		setting: { label: 'Wachtlijst', description: 'Als er een plek vrijkomt' },
	},
	surveys: {
		icon: 'list',
		setting: { label: 'Enquêtes', description: 'Als er een is voor jou' },
	},
	// What the Oyabun sends from "Melding versturen", to everyone or to chosen roles.
	announcements: {
		icon: 'volume',
		setting: { label: 'Mededelingen', description: 'Nieuws van het team' },
	},
	forms: {
		icon: 'clipboard',
		setting: { label: 'Formulieren', description: 'Een nieuw formulier van de site', url: FORMS_URL },
	},
	mail: {
		icon: 'mail',
		setting: { label: 'Mail', description: 'Nieuwe mail, ook antwoorden op een formulier', url: MAIL_URL },
	},
	// Your own expense claims (rejected, paid) have no switch: they answer something you did yourself.
	expense_claims: { icon: 'euro' },
	// A warn has no switch either: it is something the member must hear about.
	moderation: { icon: 'flag' },
	// Nor a new internal role from "Beheer": it changes what you may do in the dashboard.
	internal_roles: { icon: 'shield' },
	// Nor a page sent for approval, approved or sent back: it answers something you sent or must decide.
	content: { icon: 'file' },
};
