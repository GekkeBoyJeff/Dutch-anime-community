// MessageInbox is the inbox of "Berichten › Formulieren" and "Berichten › Mail": above the list the Filter button with
// its chosen filters and, on the right, the archive with how much is in it; what the search narrowed the list to, such
// as an organisation, with "Mail sturen"; the list; and beside it the open conversation, or a new mail in its place. The
// search over it stands in the page's header. On a computer the list and the conversation fill the rest of the screen's
// height, each scrolling on its own. On a phone and a tablet the list and the open conversation are each the whole page:
// ?id= in the address says which one is open, and the conversation then fills the screen above the tab bar.

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Pill from '@/materials/basics/Pill/Pill';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FilterMenu from '@/materials/dashboard/FilterMenu/FilterMenu';
import type { FilterMenuProps } from '@/materials/dashboard/FilterMenu/FilterMenu';
import MessageList from '@/materials/dashboard/MessageList/MessageList';
import type { MessageRow } from '@/materials/dashboard/MessageList/MessageList';
import MessageComposer from '@/materials/dashboard/messages/MessageComposer/MessageComposer';
import type { MessageComposerProps } from '@/materials/dashboard/messages/MessageComposer/MessageComposer';
import MessageConversation from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { MessageConversationProps } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// The archive at the right of the filter: how much is in it, and whether the list shows it instead of the inbox.
export type InboxArchive = {
	count: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

// What the search narrowed the list to, above it: an organisation with its addresses, or one address with its name, and
// what the list then holds ("6 mails, ook uit Archief").
export type InboxSummary = {
	icon: IconName;
	title: string;
	text: string;
	caption: string;
	// The button on its card, such as "Mail sturen"; the inbox gives it its look. Defaults to none.
	action?: ButtonProps;
};

// A new mail being written: shown in the place of the open conversation while `open`; while not, it stays as written,
// out of sight, until it is sent or thrown away.
export type InboxNewMail = MessageComposerProps & {
	open: boolean;
};

export type MessageInboxProps = {
	// The Filter button above the list and its choices.
	filter: FilterMenuProps;
	// The archive at the right of the filter.
	archive: InboxArchive;
	// What the search narrowed the list to, above it. Defaults to none: the list is the inbox or the archive.
	summary?: InboxSummary;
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
	// A new mail being written, in the place of the open conversation while it is open. Defaults to none.
	newMail?: InboxNewMail;
};

// The new mail in the place of the conversation, kept out of sight while it is not open.
const InboxNewMailPane = ({
	open,
	...composer
}: InboxNewMail) => (
	<div className={classNames('message-inbox-new-mail', !open && 'is-hidden')}>
		<MessageComposer
			{...composer}
			variant="new"
		/>
	</div>
);

const MessageInbox = ({
	filter,
	archive,
	summary,
	emptyText,
	items,
	openId,
	hasOpen,
	pageUrl,
	conversation,
	newMail,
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

		{items.length === 0 && !newMail && (
			<EmptyState
				amelia="peeking"
				text={emptyText}
			/>
		)}

		{(items.length > 0 || newMail) && (
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
					className="message-inbox-list"
				>
					{summary && (
						<div className="message-inbox-summary">
							<div className="message-inbox-summary-card">
								<Icon name={summary.icon} />
								<div className="message-inbox-summary-text">
									<p className="body is-small message-inbox-summary-title">{summary.title}</p>
									<p className="body is-caption message-inbox-summary-line">{summary.text}</p>
								</div>
								{summary.action && (
									<Button
										{...summary.action}
										variant="outline"
										size="small"
									/>
								)}
							</div>
							<p className="body is-caption message-inbox-summary-caption">{summary.caption}</p>
						</div>
					)}
					{items.length === 0 && (
						<EmptyState
							amelia="peeking"
							text={emptyText}
						/>
					)}
					{items.length > 0 && (
						<MessageList
							pageUrl={pageUrl}
							selectedId={openId}
							items={items}
						/>
					)}
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
					className="message-inbox-open"
				>
					{newMail && <InboxNewMailPane {...newMail} />}
					{!newMail?.open && conversation && (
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
