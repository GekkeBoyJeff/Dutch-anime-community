// What: the topics of a message (Help mee, Partners, Contact, Cons, Pers), in the order of the views above the
// lists, with their Dutch name and the colour of their tag.
// Why: Berichten (Formulieren and Mail), the message list and Start all name a topic, and must name it the same way.
// Use: const label = TOPICS.find((topic) => topic.value === form.topic)?.label;

import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { Database } from '@/types/database.types';

// What a message is about: the forms of the site, and the [Topic] in the subject of a mail.
export type MessageTopic = Database['public']['Enums']['message_topic'];

// The topics in the order of the views above the lists, with their name and the colour of their tag.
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
		tone: 'yellow',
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
