import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import ChatMessage from '@/materials/components/ChatMessage/ChatMessage';

// The largest the picture on the edge is drawn, measured on the site.
const IMAGE_SIZE = {
	default: 76,
	tablet: 88,
	desktop: 96,
};

/**
 * Chat is a chat window as on Discord: the channel on top and the messages under it, where a bot's answer sits one step
 * in, its drawn face on a warm tint. A picture can rest on its top edge, such as Amelia peeking over it.
 */
const Chat = ({
	channel,
	items = [],
	media,
	className,
}) => {
	const hasMedia = Boolean(media?.src);

	return (
		<div className={classNames('chat', hasMedia && 'has-media', className)}>
			{media?.src && (
				<Media
					variant="plain"
					src={media.src}
					alt={media.alt ?? ''}
					size={IMAGE_SIZE}
					ratio="1by1"
				/>
			)}
			<div className="chat-window">
				{channel && (
					<p className="chat-channel">
						<Icon name="hash" />
						{channel}
					</p>
				)}
				<div className="chat-messages">
					{items.map((message, index) => (
						<ChatMessage
							key={`${message.name}-${index}`}
							name={message.name}
							avatar={message.avatar}
							time={message.time}
							text={message.text}
							isBot={message.isBot}
						/>
					))}
				</div>
			</div>
		</div>
	);
};

export default Chat;
