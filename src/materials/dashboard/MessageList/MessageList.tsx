// MessageList is the list of "Berichten › Formulieren" and "Berichten › Mail": per message the sender and the time, the
// subject, and the topic as a tag with the start of the text.
// A consumer can set --message-list-selected-background for the row of the open message; not set, it takes the hover
// colour.

import Link from 'next/link';

import { classNames } from '@/lib/classNames';
import { countDaysAgo, formatWhen } from '@/lib/formatWhen';
import { TOPICS } from '@/lib/messageTopics';
import type { MessageTopic } from '@/lib/messageTopics';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// One message in the list.
export type MessageRow = {
	// The message's number; the row links to ?id=<id>.
	id: number;
	// Who sent it ("Name Surname", "Jaarbeurs Utrecht").
	sender: string;
	// When it came in, as ISO text.
	at: string;
	// The line under the sender: the subject of a mail, the message of a form.
	title: string;
	// Its topic, as a tag on the last line. Null for a mail without one.
	topic: MessageTopic | null;
	// The start of the text, after the tag. Empty leaves it out.
	preview: string;
	// Waits for the oyabun: a form not handled, a mail not read. Shows a dot and the sender in bold.
	isNew: boolean;
};

export type MessageListProps = {
	// The messages, newest first.
	items: MessageRow[];
	// The message open beside the list (or, on a phone and a tablet, instead of it). Defaults to none.
	selectedId?: number;
	// The page the list is on. A row links to it with ?id=, because the site is a static export: there is no page per
	// message.
	pageUrl: string;
};

const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: 'numeric',
	minute: '2-digit',
});

// "10:42" today, "Gisteren", "17 nov" before that.
const formatListTime = (at: string): string => {
	const moment = new Date(at);

	if (countDaysAgo(moment) === 0) {
		return TIME_FORMAT.format(moment);
	}

	return formatWhen(at, false);
};

type TopicTagProps = {
	// The topic to show.
	topic: MessageTopic;
};

// The tag of a topic, for the list and the open message.
export const TopicTag = ({ topic }: TopicTagProps) => {
	const matchingTopic = TOPICS.find((item) => item.value === topic);

	return (
		<Tag
			value={matchingTopic?.label ?? topic}
			tone={matchingTopic?.tone}
		/>
	);
};

// A row links to the same page with ?id=, which opens the message beside the list. scroll={false} keeps the list
// where it is, instead of jumping to the top as a new page would. Interactive does not take Next.js's `scroll`, so the
// row is a next/link of its own.
const MessageList = ({
	items,
	selectedId,
	pageUrl,
}: MessageListProps) => (
	<ul className="message-list">
		{items.map((row) => (
			<li key={row.id}>
				<Link
					href={`${pageUrl}?id=${row.id}`}
					scroll={false}
					aria-current={row.id === selectedId ? 'true' : undefined}
					className={classNames('message-list-row', row.isNew && 'is-new')}
				>
					<span className="message-list-row-top">
						<span className="body message-list-row-sender">
							{/* The dot before a new message is only colour, so a screen reader hears it as a word. */}
							{row.isNew && <VisuallyHidden value="Nieuw: " />}
							{row.sender}
						</span>
						<span className="body is-caption message-list-row-time">{formatListTime(row.at)}</span>
					</span>
					<span className="body is-small message-list-row-title">{row.title}</span>
					{(row.topic || row.preview) && (
						<span className="message-list-row-bottom">
							{row.topic && <TopicTag topic={row.topic} />}
							{row.preview && <span className="body is-caption message-list-row-preview">{row.preview}</span>}
						</span>
					)}
				</Link>
			</li>
		))}
	</ul>
);

export default MessageList;
