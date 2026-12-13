// MessageInbox is the inbox of "Berichten › Formulieren" and "Berichten › Mail": the views (everything in the inbox,
// the inbox per topic, and the archive apart at the end) with their counts above the list, and the open conversation
// beside it; the search over it stands in the page's header. On a computer the list and the conversation fill the rest
// of the screen's height, each scrolling on its own. On a phone and a tablet the list and the open conversation are
// each the whole page: ?id= in the address says which one is open, and the conversation then fills the screen above
// the tab bar.

import { classNames } from '@/lib/classNames';
import { TOPICS } from '@/lib/messages/messageTopics';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import MessageList from '@/materials/dashboard/MessageList/MessageList';
import type { MessageRow } from '@/materials/dashboard/MessageList/MessageList';
import MessageConversation from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { MessageConversationProps } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { SegmentedControlItem, SegmentedControlProps } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SelectProps } from '@/materials/forms/Select/Select';

// A view above the list: the inbox, one topic in the inbox, or the archive.
export type InboxFilter = 'inbox' | 'archive' | MessageTopic;

// What the views sort on: a form, or a mail conversation.
type InboxEntry = {
	topic: MessageTopic | null;
	archived_at: string | null;
};

export type MessageInboxProps = {
	// A choice before the views, such as the mailbox for whoever may use more than one. Defaults to none.
	choice?: SelectProps;
	// The views above the list, each with how many messages it holds, and the chosen one.
	filters: SegmentedControlProps<InboxFilter>;
	// What the inbox says when no message is in the view or matches the search.
	emptyText: string;
	// The conversations in the view that match the search, newest first.
	items: MessageRow[];
	// The conversation open beside the list. Defaults to none.
	openId?: number;
	// Whether the address opens a conversation (?id=): a phone and a tablet then show only that one.
	hasOpen: boolean;
	// The page of the inbox, where a conversation opens with ?id=.
	pageUrl: string;
	// The conversation open beside the list, with its way back to the list on a phone and a tablet. Defaults to none.
	conversation?: MessageConversationProps;
};

// The facts under the page's title: how many are in the inbox and how many of those are new, or how many are in the
// archive while it is the chosen view.
const buildInboxFacts = (inboxCount: number, newCount: number, archiveCount: number, filter: InboxFilter): MetaItem[] => {
	if (filter === 'archive') {
		return [{
			icon: 'archive',
			text: `${archiveCount} in het archief`,
		}];
	}

	if (inboxCount === 0) {
		return [{
			icon: 'inbox',
			text: 'De inbox is leeg',
		}];
	}

	return [{
		icon: 'inbox',
		text: newCount > 0 ? `${inboxCount} in de inbox · ${newCount} nieuw` : `${inboxCount} in de inbox`,
	}];
};

// The views with how many each holds, the entries of the chosen view, and the facts for the page's header, for a page
// to pass to the inbox. isNew tells which entries nobody opened yet.
export const sortIntoViews = <Entry extends InboxEntry>(entries: Entry[], filter: InboxFilter, isNew: (entry: Entry) => boolean) => {
	const inbox = entries.filter((entry) => entry.archived_at === null);
	const archive = entries.filter((entry) => entry.archived_at !== null);
	const newCount = inbox.filter(isNew).length;
	const filters: SegmentedControlItem<InboxFilter>[] = [
		{
			value: 'inbox',
			label: 'Alle',
			count: inbox.length,
		},
		...TOPICS.map((topic) => ({
			value: topic.value,
			label: topic.label,
			count: inbox.filter((entry) => entry.topic === topic.value).length,
		})),
		{
			value: 'archive',
			label: 'Archief',
			icon: 'archive',
			count: archive.length,
			isApart: true,
		},
	];
	let chosen = inbox.filter((entry) => entry.topic === filter);

	if (filter === 'inbox') {
		chosen = inbox;
	}

	if (filter === 'archive') {
		chosen = archive;
	}

	return {
		filters,
		chosen,
		facts: buildInboxFacts(inbox.length, newCount, archive.length, filter),
	};
};

const MessageInbox = ({
	choice,
	filters,
	emptyText,
	items,
	openId,
	hasOpen,
	pageUrl,
	conversation,
}: MessageInboxProps) => (
	<div className={classNames('message-inbox', hasOpen && 'has-open')}>
		<FilterBar
			choice={choice}
			filters={filters}
		/>

		{items.length === 0 && (
			<EmptyState
				amelia="peeking"
				text={emptyText}
			/>
		)}

		{items.length > 0 && (
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
					className="message-inbox-list"
				>
					<MessageList
						pageUrl={pageUrl}
						selectedId={openId}
						items={items}
					/>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
					className="message-inbox-open"
				>
					{conversation && (
						<MessageConversation
							key={openId}
							{...conversation}
						/>
					)}
				</Column>
			</Columns>
		)}
	</div>
);

export default MessageInbox;
