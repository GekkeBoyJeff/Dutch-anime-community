// MessageList is the list of "Berichten › Formulieren" and "Berichten › Mail": per message who sent it, the mailbox it
// came in at and the time, the subject, and the start of its newest text, after the writer when that is an answer of
// DAC.
// A consumer can set --message-list-selected-ring to none, where the row of the open message is not marked; not set, it
// has a ring in the colour of the text.

import { animateListRows } from '@/lib/animateListRows';
import { classNames } from '@/lib/classNames';
import { formatWhen } from '@/lib/formatDates';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// One message in the list.
export type MessageRow = {
	// The message's number; the row links to ?id=<id>.
	id: number;
	// Who sent it ("Name Surname", "Jaarbeurs Utrecht").
	sender: string;
	// When the newest message came in or went out, as ISO text.
	at: string;
	// The line under the sender: the subject of a mail, the message of a form.
	title: string;
	// The mailbox it came in at, before the time: 'info@' for info@…. Defaults to none.
	mailbox?: string;
	// Where it stands, as a small tag before the time ("Archief" in a list that holds the archive too). Defaults to none.
	tag?: TagProps;
	// The start of the newest text, under the subject. Empty leaves it out.
	preview: string;
	// Who wrote the newest text when it is an answer of DAC ("Jij", or the name of someone else in the team), before it
	// with an arrow. Defaults to none: the newest text came in.
	previewAuthor?: string;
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
					<span className="message-list-row-top">
						<span className="body is-small message-list-row-sender">
							{row.isNew && <VisuallyHidden value="Nieuw: " />}
							{row.sender}
						</span>
						{row.tag && (
							<Tag
								{...row.tag}
								size="small"
							/>
						)}
						{row.mailbox && <span className="body is-caption message-list-row-mailbox">{row.mailbox}</span>}
						<span className="body is-caption message-list-row-time">{formatWhen(row.at, 'time')}</span>
					</span>
					<span className="body is-small message-list-row-title">{row.title}</span>
					{row.preview && (
						<span className="body is-caption message-list-row-preview">
							{row.previewAuthor && (
								<span className="message-list-row-preview-author">
									<Icon name="reply" />
									{row.previewAuthor}
								</span>
							)}
							{row.preview}
						</span>
					)}
				</Interactive>
			</li>
		))}
	</ul>
);

export default MessageList;
