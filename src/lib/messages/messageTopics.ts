// What: the topics of a message (Help mee, Partners, Contact, Cons, Pers), in the order of the views above the
// lists, with their Dutch name and the colour of their tag; and a subject without the [Topic] in it.
// Why: Berichten (Formulieren and Mail), the message list and Start all name a topic, and must name it the same way.
// Use: const label = TOPICS.find((topic) => topic.value === form.topic)?.label; removeTopicMarker(mail.subject)

import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { Database } from '@/types/database.types';

// What a message is about: the forms of the site, and the [Topic] in the subject of a mail.
export type MessageTopic = Database['public']['Enums']['message_topic'];

// The topics in the order of the views above the lists, with their name and the colour of their tag. Each name is also
// its [Topic] in a subject: private.set_mail_topic() reads a mail's topic from it and reply_to_message() writes it
// before the subject of an answer to a form, so removeTopicMarker takes out exactly those markers. A name changed here
// is changed there too.
export const TOPICS: {
	value: MessageTopic;
	label: string;
	tone: TagTone;
}[] = [
	{
		value: 'help_mee',
		label: 'Help mee',
		tone: 'purple',
	},
	{
		value: 'partners',
		label: 'Partners',
		tone: 'butter',
	},
	{
		value: 'contact',
		label: 'Contact',
		tone: 'default',
	},
	{
		value: 'cons',
		label: 'Cons',
		tone: 'purple',
	},
	{
		value: 'pers',
		label: 'Pers',
		tone: 'default',
	},
];

// A [Topic] in a subject, in any case and with the space after it: the same markers private.set_mail_topic() in the
// database reads a mail's topic from.
const TOPIC_MARKER = new RegExp(`\\[(${TOPICS.map((topic) => topic.label).join('|')})\\]\\s*`, 'gi');

// The subject without its [Topic] ("[Cons] Standplaats op Voorbeeldcon" → "Standplaats op Voorbeeldcon"), because the
// topic shows as a tag beside it.
export const removeTopicMarker = (subject: string): string => subject.replace(TOPIC_MARKER, '').trim();
