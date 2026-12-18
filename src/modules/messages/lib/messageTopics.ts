// What: the topics of a message (Help mee, Partners, Contact, Cons, Pers), in the order of the Filter's choices, with
// their Dutch name; and a subject without the [Topic] in it.
// Why: Berichten (Formulieren and Mail) and Start both name a topic, and must name it the same way.
// Use: const label = TOPICS.find((topic) => topic.value === form.topic)?.label; removeTopicMarker(mail.subject)

import type { FilterChoiceSection } from '@/lib/filterByChoices';
import type { Database } from '@/types/database.types';

// What a message is about: the forms of the site, and the [Topic] in the subject of a mail.
export type MessageTopic = Database['public']['Enums']['message_topic'];

// The topics, with their name. Each name is also
// its [Topic] in a subject: private.set_mail_topic() reads a mail's topic from it and reply_to_message() writes it
// before the subject of an answer to a form, so removeTopicMarker takes out exactly those markers. A name changed here
// is changed there too.
export const TOPICS: {
	value: MessageTopic;
	label: string;
}[] = [
	{
		value: 'help_mee',
		label: 'Help mee',
	},
	{
		value: 'partners',
		label: 'Partners',
	},
	{
		value: 'contact',
		label: 'Contact',
	},
	{
		value: 'cons',
		label: 'Cons',
	},
	{
		value: 'pers',
		label: 'Pers',
	},
];

// A [Topic] in a subject, in any case and with the space after it: the same markers private.set_mail_topic() in the
// database reads a mail's topic from.
const TOPIC_MARKER = new RegExp(`\\[(${TOPICS.map((topic) => topic.label).join('|')})\\]\\s*`, 'gi');

// The subject without its [Topic] ("[Cons] Standplaats op Voorbeeldcon" → "Standplaats op Voorbeeldcon"): the Filter
// chooses by topic, so the marker would only repeat it.
export const removeTopicMarker = (subject: string): string => subject.replace(TOPIC_MARKER, '').trim();

// The section "Onderwerp" of a Filter over messages (filterByChoices): every topic in alphabetical order, and "Zonder
// onderwerp" for a message without one.
export const buildTopicChoices = <Entry extends { topic: MessageTopic | null }>(): FilterChoiceSection<Entry> => ({
	heading: 'Onderwerp',
	items: [
		...TOPICS.toSorted((first, second) => first.label.localeCompare(second.label)).map((topic) => ({
			value: `topic-${topic.value}`,
			label: topic.label,
			matches: (entry: Entry) => entry.topic === topic.value,
		})),
		{
			value: 'topic-none',
			label: 'Zonder onderwerp',
			matches: (entry: Entry) => entry.topic === null,
		},
	],
});
