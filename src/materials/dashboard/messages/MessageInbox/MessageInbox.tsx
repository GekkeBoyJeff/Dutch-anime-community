// MessageInbox is the inbox of "Berichten › Formulieren" and "Berichten › Mail": above the list the Filter button with
// its chosen filters and, on the right, the archive with how much is in it (on a phone a choice in the Filter), or in
// their place what the search narrowed the list to, such as an organisation, with "Mail sturen"; the list; and beside
// it the open conversation, or a new mail in its place.
// Where nothing is open and the list is empty, one card over the whole width says so. The search over it stands in the
// page's header. On a computer the list and the conversation fill the rest of the screen's height, each scrolling on
// its own. On a phone and a tablet the list and the open conversation are each the whole page: ?id= in the address says
// which one is open, and the conversation then fills the screen above the tab bar.

import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Alert from '@/materials/basics/Alert/Alert';
import type { AlertProps } from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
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

// What the search narrowed the list to, as a card above it: an organisation with its addresses, or one address with its
// name.
export type InboxSummary = {
	icon: IconName;
	title: string;
	text: string;
	// The button under it, such as "Mail sturen"; the inbox gives it its look. Defaults to none.
	action?: ButtonProps;
};

// A new mail being written: shown in the place of the open conversation while `open`; while not, it stays as written,
// out of sight, until it is sent or thrown away.
export type InboxNewMail = MessageComposerProps & {
	open: boolean;
};

export type MessageInboxProps = {
	// The Filter button above the list and its choices; only with the archive. Defaults to none: the bar names the inbox
	// ("Inbox") instead.
	filter?: FilterMenuProps;
	// The archive at the right of the filter. Defaults to none: no bar above the list at all, as while the search narrowed
	// the list (summary) or for a member who has no mailbox yet.
	archive?: InboxArchive;
	// Warnings above the list, such as a mailbox whose new mail cannot be fetched. Defaults to none.
	alerts?: AlertProps[];
	// What the search narrowed the list to, as a card above it. Defaults to none: the list is the inbox or the archive.
	summary?: InboxSummary;
	// The line above the list that says what it holds ("6 mails, ook uit Archief"). Defaults to none.
	caption?: string;
	// What stands where no message is: in the list's place beside the open conversation, or, with nothing open, as one
	// card over the whole width.
	empty: EmptyStateProps;
	// The conversations that the archive's choice, the search and the filter leave, newest first.
	items: MessageRow[];
	// The conversation open beside the list, whose row the list marks on a computer. Defaults to none.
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
			open={open}
		/>
	</div>
);

// The card of what the search narrowed the list to: its icon in a tile, its name and addresses, and the button under it.
const InboxSummaryCard = ({
	icon,
	title,
	text,
	action,
}: InboxSummary) => (
	<div className="message-inbox-summary">
		<div className="message-inbox-summary-head">
			<span className="message-inbox-summary-icon">
				<Icon name={icon} />
			</span>
			<div className="message-inbox-summary-text">
				<p className="body is-small message-inbox-summary-title">{title}</p>
				<p className="body is-caption message-inbox-summary-line">{text}</p>
			</div>
		</div>
		{action && (
			<Button
				{...action}
				variant="secondary"
				isWide
			/>
		)}
	</div>
);

// The value of the archive as a choice in the Filter, where a phone has it instead of its own button.
const ARCHIVE_CHOICE = 'archive';

// The Filter with the archive as its last choice, for a phone: ticking it shows the archive instead of the inbox.
const addArchiveChoice = (filter: FilterMenuProps, archive: InboxArchive): FilterMenuProps => ({
	...filter,
	sections: [
		...filter.sections,
		{
			heading: 'Archief',
			items: [{
				value: ARCHIVE_CHOICE,
				label: 'Laat het archief zien',
				detail: String(archive.count),
				chip: 'Archief',
			}],
		},
	],
	value: archive.open ? [...filter.value, ARCHIVE_CHOICE] : filter.value,
	onValueChange: (value) => {
		archive.onOpenChange(value.includes(ARCHIVE_CHOICE));
		filter.onValueChange(value.filter((chosen) => chosen !== ARCHIVE_CHOICE));
	},
});

type InboxBarProps = {
	// The Filter, or none for the word "Inbox".
	filter?: FilterMenuProps;
	archive: InboxArchive;
};

// The bar above the list: the Filter, or "Inbox" without one, and the archive at the right with how much is in it. On a
// phone with a Filter the archive is the last choice of the Filter's sheet instead of a button of its own.
const InboxBar = ({
	filter,
	archive,
}: InboxBarProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const isArchiveInFilter = isPhone && filter !== undefined;

	return (
		<div className="message-inbox-bar">
			{filter && <FilterMenu {...(isArchiveInFilter ? addArchiveChoice(filter, archive) : filter)} />}
			{!filter && <p className="body is-small message-inbox-bar-label">Inbox</p>}
			{!isArchiveInFilter && (
				<Interactive
					className={classNames('message-inbox-archive', archive.open && 'is-active')}
					ariaPressed={archive.open}
					onClick={() => archive.onOpenChange(!archive.open)}
				>
					<Icon name="archive" />
					Archief
					<span className="message-inbox-archive-count">{archive.count}</span>
				</Interactive>
			)}
		</div>
	);
};

const MessageInbox = ({
	filter,
	archive,
	alerts = [],
	summary,
	caption,
	empty,
	items,
	openId,
	hasOpen,
	pageUrl,
	conversation,
	newMail,
}: MessageInboxProps) => {
	const isEmpty = items.length === 0 && !conversation && !newMail;
	// Below the desktop width the list and the open conversation are never side by side, so no row is marked as open.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);

	return (
		<div className={classNames('message-inbox', hasOpen && 'has-open')}>
			{isEmpty && archive && (
				<InboxBar
					filter={filter}
					archive={archive}
				/>
			)}

			{isEmpty && alerts.map((alert) => (
				<Alert
					key={alert.title}
					{...alert}
				/>
			))}

			{isEmpty && (
				<div className="message-inbox-empty">
					<EmptyState
						{...empty}
						size="page"
					/>
				</div>
			)}

			{!isEmpty && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
						className="message-inbox-list"
					>
						{archive && (
							<InboxBar
								filter={filter}
								archive={archive}
							/>
						)}
						{alerts.map((alert) => (
							<Alert
								key={alert.title}
								{...alert}
							/>
						))}
						{summary && <InboxSummaryCard {...summary} />}
						{caption && <p className="body is-caption message-inbox-caption">{caption}</p>}
						{items.length === 0 && <EmptyState {...empty} />}
						{items.length > 0 && (
							<MessageList
								pageUrl={pageUrl}
								selectedId={isBelowDesktop ? undefined : openId}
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
};

export default MessageInbox;
