// ChatMessage is one message as on Discord: the round face of who wrote it, their name and the time, and what they
// wrote, in a bubble on the background of the colour set. A bot carries the small tag "Bot" beside its name.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Content from '@/materials/basics/Content/Content';
import Tag from '@/materials/basics/Tag/Tag';

export type ChatMessageProps = {
	// Who wrote it: 'Noor', or 'Amelia'.
	name: string;
	// Their face: a photo, or Amelia's drawing for the DAC bot. Without a photo it shows the letters of the name.
	// Defaults to none.
	avatar?: AvatarProps;
	// When it was sent: '19:42'. Defaults to none.
	time?: string;
	// What they wrote. May contain <strong> for a word in bold.
	text: string;
	// Whether a bot wrote it, shown with the small tag "Bot" beside the name and the class is-bot on the root, for a
	// consumer that sets bot messages apart. Defaults to false.
	isBot?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const ChatMessage = ({
	name,
	avatar,
	time,
	text,
	isBot = false,
	className,
}: ChatMessageProps) => {
	return (
		<div className={classNames('chat-message', isBot && 'is-bot', className)}>
			<Avatar
				src={avatar?.src}
				name={avatar?.name ?? name}
				alt={avatar?.alt}
				size={32}
			/>
			<div className="chat-message-body">
				<p className="chat-message-head">
					<span className="chat-message-name">{name}</span>
					{isBot && (
						<Tag
							value="Bot"
							tone="ink"
							size="small"
						/>
					)}
					{time && (
						<span className="chat-message-time">{time}</span>
					)}
				</p>
				<Content
					value={text}
					size="small"
				/>
			</div>
		</div>
	);
};

export default ChatMessage;
