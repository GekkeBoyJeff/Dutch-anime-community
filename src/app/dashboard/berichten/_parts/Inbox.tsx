import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import { TOPICS } from '@/lib/messageTopics';
import type { MessageTopic } from '@/lib/messageTopics';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import MessageList from '@/materials/dashboard/MessageList/MessageList';
import type { MessageRow } from '@/materials/dashboard/MessageList/MessageList';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The inbox of "Berichten › Formulieren" and "Berichten › Mail": the views (everything in the inbox, the inbox per
// topic, and the archive) with their counts and a search above the list, and the open conversation beside it. On a
// phone and a tablet the list and the open conversation are each the whole page: ?id= in the address says which one is
// open.

// A view above the list: the inbox, one topic in the inbox, or the archive.
export type InboxFilter = 'inbox' | 'archive' | MessageTopic;

// What the views sort on: a form, or a mail conversation.
type InboxEntry = {
	topic: MessageTopic | null;
	archived_at: string | null;
};

// The choice of mailbox before the views: "Alle mailboxen" and each address.
type MailboxChoice = {
	items: SelectOption[];
	value: string;
	onValueChange: (value: string | null) => void;
};

type InboxProps = {
	// The choice of mailbox, for whoever may use more than one. Defaults to none.
	mailboxChoice?: MailboxChoice;
	// The views above the list, each with how many messages it holds.
	filters: SegmentedControlItem<InboxFilter>[];
	// The view that is chosen.
	filter: InboxFilter;
	// What the views choose, for a screen reader ("Welke mail").
	filterLabel: string;
	// Called with the view that was chosen.
	onFilterChange: (filter: InboxFilter) => void;
	// What is typed in the search box.
	search: string;
	// The text in the empty search box ("Zoek in de mail").
	searchPlaceholder: string;
	// What the search box searches, for a screen reader.
	searchLabel: string;
	// Called with what is typed in the search box.
	onSearchChange: (search: string) => void;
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
	// The open conversation.
	children: ReactNode;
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

const Inbox = ({
	mailboxChoice,
	filters,
	filter,
	filterLabel,
	onFilterChange,
	search,
	searchPlaceholder,
	searchLabel,
	onSearchChange,
	emptyText,
	items,
	openId,
	hasOpen,
	pageUrl,
	backLabel,
	children,
}: InboxProps) => (
	<div className={classNames('messages-inbox', hasOpen && 'has-open')}>
		<div className="messages-inbox-filters">
			{mailboxChoice && (
				<Select
					ariaLabel="Welke mailbox"
					size="small"
					items={mailboxChoice.items}
					value={mailboxChoice.value}
					onValueChange={mailboxChoice.onValueChange}
				/>
			)}
			<SegmentedControl<InboxFilter>
				items={filters}
				value={filter}
				ariaLabel={filterLabel}
				onValueChange={onFilterChange}
			/>
			<TextInput
				type="search"
				size="small"
				icon="search"
				placeholder={searchPlaceholder}
				aria-label={searchLabel}
				value={search}
				onChange={(change) => onSearchChange(change.target.value)}
			/>
		</div>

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
					className="messages-inbox-list"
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
					className="messages-inbox-open"
				>
					<Button
						value={backLabel}
						icon="arrow-left"
						iconPosition="start"
						variant="secondary"
						size="small"
						url={pageUrl}
					/>
					{children}
				</Column>
			</Columns>
		)}
	</div>
);

export default Inbox;
