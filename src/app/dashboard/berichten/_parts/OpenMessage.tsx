import type { ReactNode } from 'react';

import type { MessageTopic } from '@/lib/messageTopics';
import Button from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import { TopicTag } from '@/materials/dashboard/MessageList/MessageList';

// The open form or mail in "Berichten": its topic, where or from whom it came and when, a ⋯ menu, the subject as its
// title, the message itself with its answers, and under it "Beantwoorden" and one more button. On a phone those
// buttons sit in the header instead (getPhoneActions).

// The button beside "Beantwoorden", such as "Afgehandeld" or "Archiveren".
export type OpenMessageAction = {
	value: string;
	icon: IconName;
	// Where the icon goes. Defaults to the end.
	iconPosition?: 'start' | 'end';
	onClick: () => void;
};

type OpenMessageProps = {
	// The subject: the title, and the card's name for a screen reader.
	title: string;
	// Its topic, as a tag at the start of the line above the title. Null for a mail without one.
	topic: MessageTopic | null;
	// The line above the title: where or from whom it came, and when.
	meta: string;
	// A tag at the end of that line, such as "Afgehandeld". Defaults to none.
	tag?: TagProps;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// What the ⋯ menu holds.
	menuItems: MenuItem[];
	// Whether the box to write an answer is open: the buttons under the message are gone then.
	isReplying: boolean;
	// Called by "Beantwoorden".
	onReply: () => void;
	// The button beside "Beantwoorden". Defaults to none.
	action?: OpenMessageAction;
	// The message itself, its files and its answers.
	children: ReactNode;
};

// The buttons of the open message for the header on a phone, where they sit in the round button at the bottom of the
// screen, where the thumb reaches them; on a wider screen they stay under the message.
export const getPhoneActions = (action: OpenMessageAction | undefined, onReply: () => void): HeaderAction[] => [
	...(action
		? [{
			...action,
			variant: 'secondary' as const,
			isPhoneOnly: true,
		}]
		: []),
	{
		value: 'Beantwoorden',
		icon: 'reply',
		isPhoneOnly: true,
		onClick: onReply,
	},
];

const OpenMessage = ({
	title,
	topic,
	meta,
	tag,
	menuLabel,
	menuItems,
	isReplying,
	onReply,
	action,
	children,
}: OpenMessageProps) => (
	<Card
		variant="outline"
		ariaLabel={title}
	>
		<div className="messages-inbox-head">
			<p className="body is-small messages-inbox-meta">
				{topic && <TopicTag topic={topic} />}
				<span>{meta}</span>
				{tag && (
					<Tag
						value={tag.value}
						tone={tag.tone}
					/>
				)}
			</p>
			<Menu
				triggerLabel={menuLabel}
				items={menuItems}
			/>
		</div>
		<Title
			text={title}
			size={3}
			element="h2"
		/>
		{children}
		{!isReplying && (
			<div className="messages-inbox-actions">
				<Button
					value="Beantwoorden"
					icon="reply"
					size="small"
					onClick={onReply}
				/>
				{action && (
					<Button
						value={action.value}
						icon={action.icon}
						iconPosition={action.iconPosition}
						variant="secondary"
						size="small"
						onClick={action.onClick}
					/>
				)}
			</div>
		)}
	</Card>
);

export default OpenMessage;
