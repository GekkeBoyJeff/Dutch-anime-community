// Chat is a chat window as on Discord: the channel on top and the messages under it, where a bot's answer sits one step
// in, its drawn face on a warm tint. A picture can rest on its top edge, such as Amelia peeking over it.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import ChatMessage from '@/materials/components/ChatMessage/ChatMessage';
import type { ChatMessageProps } from '@/materials/components/ChatMessage/ChatMessage';

export type ChatProps = {
	// The channel on top, without the hash: 'welkom'. Leave it out for no bar on top.
	channel?: string;
	// The messages, top to bottom. Defaults to none.
	items?: ChatMessageProps[];
	// A picture that rests on the window's top edge, near the right: Amelia peeking over it. Defaults to none.
	media?: MediaProps;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The largest the picture on the edge is drawn, measured on the site.
const IMAGE_SIZE = 96;

const Chat = ({
	channel,
	items = [],
	media,
	className,
}: ChatProps) => {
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
					className="chat-media"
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
							className={classNames('chat-message-item', message.isBot && 'is-bot')}
						/>
					))}
				</div>
			</div>
		</div>
	);
};

export default Chat;
