import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Content from '@/materials/basics/Content/Content';
import Tag from '@/materials/basics/Tag/Tag';

/**
 * ChatMessage is one message as on Discord: the round face of who wrote it, their name and the time, and what they
 * wrote, in a bubble on the background of the colour set. A bot carries the small tag "Bot" beside its name.
 */
const ChatMessage = ({
	name,
	avatar,
	time,
	text,
	isBot = false,
	className,
}) => {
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
