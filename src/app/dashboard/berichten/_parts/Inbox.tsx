import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import MessageList from '@/materials/dashboard/MessageList/MessageList';
import type { MessageRow } from '@/materials/dashboard/MessageList/MessageList';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The inbox of "Berichten › Formulieren" and "Berichten › Mail": views per topic with their counts and a search above
// the list, and the open message beside it. On a phone and a tablet the list and the open message are each the whole
// page: ?id= in the address says which message is open.

type InboxProps<Filter extends string> = {
	// The views above the list, each with how many messages it holds.
	filters: SegmentedControlItem<Filter>[];
	// The view that is chosen.
	filter: Filter;
	// What the views choose, for a screen reader ("Welke mail").
	filterLabel: string;
	// Called with the view that was chosen.
	onFilterChange: (filter: Filter) => void;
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
	// The messages in the view that match the search, newest first.
	items: MessageRow[];
	// The message open beside the list. Defaults to none.
	openId?: number;
	// Whether the address opens a message (?id=): a phone and a tablet then show only that message.
	hasOpen: boolean;
	// The page of the inbox, where a message opens with ?id=.
	pageUrl: string;
	// The button back to the list on a phone and a tablet ("Formulieren").
	backLabel: string;
	// The open message.
	children: ReactNode;
};

const Inbox = <Filter extends string>({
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
}: InboxProps<Filter>) => (
	<div className={classNames('messages-inbox', hasOpen && 'has-open')}>
		<div className="messages-inbox-filters">
			<SegmentedControl<Filter>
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
