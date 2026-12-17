// MessageInbox is the inbox of "Berichten › Formulieren" and "Berichten › Mail": above the list the Filter button with
// its chosen filters and, on the right, the archive with how much is in it; the list; and the open conversation beside
// it. The search over it stands in the page's header. On a computer the list and the conversation fill the rest of the
// screen's height, each scrolling on its own. On a phone and a tablet the list and the open conversation are each the
// whole page: ?id= in the address says which one is open, and the conversation then fills the screen above the tab bar.

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Pill from '@/materials/basics/Pill/Pill';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FilterMenu from '@/materials/dashboard/FilterMenu/FilterMenu';
import type { FilterMenuProps } from '@/materials/dashboard/FilterMenu/FilterMenu';
import MessageList from '@/materials/dashboard/MessageList/MessageList';
import type { MessageRow } from '@/materials/dashboard/MessageList/MessageList';
import MessageConversation from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { MessageConversationProps } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// The archive at the right of the filter: how much is in it, and whether the list shows it instead of the inbox.
export type InboxArchive = {
	count: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export type MessageInboxProps = {
	// The Filter button above the list and its choices.
	filter: FilterMenuProps;
	// The archive at the right of the filter.
	archive: InboxArchive;
	// What the inbox says when no message is in the list or matches the search and the filter.
	emptyText: string;
	// The conversations that the archive's choice, the search and the filter leave, newest first.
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

const MessageInbox = ({
	filter,
	archive,
	emptyText,
	items,
	openId,
	hasOpen,
	pageUrl,
	conversation,
}: MessageInboxProps) => (
	<div className={classNames('message-inbox', hasOpen && 'has-open')}>
		<div className="message-inbox-bar">
			<FilterMenu {...filter} />
			<Pill
				value="Archief"
				icon="archive"
				count={archive.count}
				isCountApart
				isActive={archive.open}
				onClick={() => archive.onOpenChange(!archive.open)}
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
