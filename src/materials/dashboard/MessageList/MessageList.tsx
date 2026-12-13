// MessageList is the list of "Berichten › Formulieren" and "Berichten › Mail": per message the sender's face, the sender
// and the time, the subject, the start of the text, and under it the topic and the mailbox as tags.
// A consumer can set --message-list-selected-ring to none, where the row of the open message is not marked; not set, it
// has a ring in the colour of the text.

import { animateListRows } from '@/lib/animateListRows';
import { classNames } from '@/lib/classNames';
import { formatWhen } from '@/lib/formatDates';
import { TOPICS } from '@/lib/messages/messageTopics';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// One message in the list.
export type MessageRow = {
	// The message's number; the row links to ?id=<id>.
	id: number;
	// Who sent it ("Name Surname", "Jaarbeurs Utrecht").
	sender: string;
	// The sender's face: the photo of the member who sent it. Defaults to none: Amelia shows.
	avatar?: AvatarProps;
	// When it came in, as ISO text.
	at: string;
	// The line under the sender: the subject of a mail, the message of a form.
	title: string;
	// Its topic, as a tag on the last line. Null for a mail without one.
	topic: MessageTopic | null;
	// The mailbox it came in at, as a tag after the topic: 'info' for info@…. Defaults to none.
	mailbox?: string;
	// The start of the text, under the subject. Empty leaves it out.
	preview: string;
	// Not read yet: a form or a mail conversation nobody opened. Shows a dot, and the sender, the subject and the time
	// heavier.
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

// A row links to the same page with ?id=, which opens the message beside the list. The list keeps its scroll position,
// instead of jumping to the top as a new page would.
const MessageList = ({
	items,
	selectedId,
	pageUrl,
}: MessageListProps) => (
	<ul
		ref={animateListRows}
		className="message-list"
	>
		{items.map((row) => (
			<li
				key={row.id}
				className={classNames('message-list-row', row.isNew && 'is-new')}
			>
				<Interactive
					url={`${pageUrl}?id=${row.id}`}
					isScrollKept
					ariaCurrent={row.id === selectedId ? 'true' : undefined}
				>
					<Avatar
						src={row.avatar?.src}
						size={40}
					/>
					<span className="message-list-row-text">
						<span className="message-list-row-top">
							<span className="body is-small message-list-row-sender">
								{row.isNew && <VisuallyHidden value="Nieuw: " />}
								{row.sender}
							</span>
							<span className="body is-caption message-list-row-time">{formatWhen(row.at, 'time')}</span>
						</span>
						<span className="body is-small message-list-row-title">{row.title}</span>
						{row.preview && <span className="body is-caption message-list-row-preview">{row.preview}</span>}
						{(row.topic || row.mailbox) && (
							<span className="message-list-row-tags">
								{row.topic && <TopicTag topic={row.topic} />}
								{row.mailbox && (
									<Tag
										value={row.mailbox}
										icon="at-sign"
									/>
								)}
							</span>
						)}
					</span>
				</Interactive>
			</li>
		))}
	</ul>
);

export default MessageList;
