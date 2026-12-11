// MessageInbox is the inbox of "Berichten › Formulieren" and "Berichten › Mail": the views (everything in the inbox,
// the inbox per topic, and the archive) with their counts and a search above the list, and the open conversation beside
// it. On a phone and a tablet the list and the open conversation are each the whole page: ?id= in the address says
// which one is open.

import { classNames } from '@/lib/classNames';
import { TOPICS } from '@/lib/messages/messageTopics';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { FilterBarSearch } from '@/materials/dashboard/FilterBar/FilterBar';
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
	// The search over the list.
	search: FilterBarSearch;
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
	// The button back to the list on a phone and a tablet ("Formulieren").
	backLabel: string;
	// The conversation open beside the list. Defaults to none.
	conversation?: MessageConversationProps;
};

// The views with how many each holds, and the entries of the chosen view, for a page to pass to the inbox.
export const sortIntoViews = <Entry extends InboxEntry>(entries: Entry[], filter: InboxFilter) => {
	const inbox = entries.filter((entry) => entry.archived_at === null);
	const archive = entries.filter((entry) => entry.archived_at !== null);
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
			count: archive.length,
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
	};
};

const MessageInbox = ({
	choice,
	filters,
	search,
	emptyText,
	items,
	openId,
	hasOpen,
	pageUrl,
	backLabel,
	conversation,
}: MessageInboxProps) => (
	<div className={classNames('message-inbox', hasOpen && 'has-open')}>
		<FilterBar
			choice={choice}
			filters={filters}
			search={search}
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
						desktop: 5,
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
						desktop: 7,
					}}
					className="message-inbox-open"
				>
					<Button
						value={backLabel}
						icon="arrow-left"
						iconPosition="start"
						variant="secondary"
						size="small"
						url={pageUrl}
					/>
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
