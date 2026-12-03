// QuestionChat is the "Vragen als chat" block: the questions new members ask, each answered by a bot, as a chat on
// Discord beside the head; under the head a note on where to ask what is not answered. On a tablet and a phone the chat
// stands under the head, and the note under the chat.

import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Chat from '@/materials/components/Chat/Chat';
import type { ChatMessageProps } from '@/materials/components/ChatMessage/ChatMessage';
import type { NoteProps } from '@/materials/components/Note/Note';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One question in the chat, with the bot's answer under it.
export type QuestionChatItem = {
	// Who asks: 'Noor'. Their face shows the letters of the name.
	name: string;
	// When it was asked; the bot answers in the same minute: '19:42'. Defaults to none.
	time?: string;
	// The question: 'Kost het iets om lid te worden?'.
	title: string;
	// The bot's answer. May contain <strong> for a word in bold.
	text: string;
};

// Who answers every question: the DAC bot.
export type QuestionChatBot = {
	// The bot's name: 'Amelia'.
	name: string;
	// The bot's face: Amelia's drawing. Defaults to none: the letters of the name.
	avatar?: AvatarProps;
};

export type QuestionChatProps = {
	// The section head: the label, the title and the intro.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The channel on top of the chat, without the hash: 'welkom'. Defaults to none: no bar on top.
	channel?: string;
	// The questions, each with the bot's answer, top to bottom. Defaults to none.
	items?: QuestionChatItem[];
	// Who answers. Defaults to none: the answers stand without a name.
	bot?: QuestionChatBot;
	// The picture resting on the chat's top edge: Amelia peeking over it. Leave it out where the page's head already
	// shows her. Defaults to none.
	media?: MediaProps;
	// Where to ask what is not answered: a title, a sentence and a link. Leave it out for no note.
	note?: NoteProps;
	// The section's colour. Defaults to white.
	colorset?: Colorset;
};

// Whether an address leads off the site, so its link gets the arrow that points out.
const isExternalUrl = (url: string): boolean => /^https?:\/\//.test(url);

const QuestionChat = ({
	heading,
	level = 2,
	channel,
	items = [],
	bot,
	media,
	note,
	colorset = 'white',
}: QuestionChatProps) => {
	// Each question as a message of whoever asks it, then the bot's answer.
	const messages: ChatMessageProps[] = [];
	for (const item of items) {
		messages.push({
			name: item.name,
			time: item.time,
			text: item.title,
		});
		messages.push({
			name: bot?.name ?? '',
			avatar: bot?.avatar,
			time: item.time,
			text: item.text,
			isBot: true,
		});
	}

	// The note's title is one level under the block's title.
	const NoteTitle = level === 1 ? 'h2' : 'h3';

	return (
		<Section
			colorset={colorset}
			className="question-chat"
		>
			<Container>
				<Columns className="question-chat-columns">
					{heading && (
						<Column
							span={{
								default: 12,
								desktop: 5,
							}}
						>
							<SectionHead
								{...heading}
								level={level}
								layout="beside"
							/>
						</Column>
					)}

					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
						className="question-chat-chat"
					>
						<Chat
							channel={channel}
							items={messages}
							media={media}
						/>
					</Column>

					{note?.title && (
						<Column
							span={{
								default: 12,
								desktop: 5,
							}}
							className="question-chat-note"
						>
							<NoteTitle className="title is-h4">{note.title}</NoteTitle>
							{note.text && (
								<p className="body is-small question-chat-note-text">{note.text}</p>
							)}
							{note.action?.url && (
								<Link
									value={note.action.value}
									url={note.action.url}
									icon={isExternalUrl(note.action.url) ? 'arrow-up-right' : 'arrow-right'}
									className="question-chat-note-link"
								/>
							)}
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default QuestionChat;
