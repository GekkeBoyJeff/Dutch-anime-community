import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

import Chat from './Chat/Chat';

// Whether an address leads off the site, so its link gets the arrow that points out.
const isExternalUrl = (url) => /^https?:\/\//.test(url);

/**
 * QuestionChat is the "Vragen als chat" block: the questions new members ask, each answered by a bot, as a chat on
 * Discord beside the head; under the head a note on where to ask what is not answered. On a tablet and a phone the chat
 * stands under the head, and the note under the chat.
 */
const QuestionChat = ({
	// The section head: the label, the title and the intro.
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The channel on top of the chat, without the hash: 'welkom'. Defaults to none: no bar on top.
	channel,
	// The questions, each with the bot's answer under it, top to bottom.
	// name: Who asks: 'Noor'. Their face shows the letters of the name.
	// time: When it was asked; the bot answers in the same minute: '19:42'.
	// title: The question: 'Kost het iets om lid te worden?'.
	// text: The bot's answer. May contain <strong> for a word in bold.
	items = [],
	// Who answers every question: the DAC bot. Defaults to none: the answers stand without a name.
	// name: The bot's name: 'Amelia'.
	// avatar: The bot's face: Amelia's drawing. Defaults to none: the letters of the name.
	bot,
	// The picture resting on the chat's top edge: Amelia peeking over it. Leave it out where the page's head already
	// shows her.
	media,
	// Where to ask what is not answered: a title, a sentence and a link. Leave it out for no note.
	note,
	// The section's colour. Defaults to white.
	colorset = 'white',
}) => {
	// Each question as a message of whoever asks it, then the bot's answer.
	const messages = [];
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
	const noteElement = level === 1 ? 'h2' : 'h3';

	return (
		<Section
			colorset={colorset}
			className="question-chat"
		>
			<Container>
				<Columns>
					{heading && (
						<Column span={{ desktop: 5 }}>
							<SectionHead
								{...heading}
								level={level}
							/>
						</Column>
					)}

					<Column
						span={{ desktop: 7 }}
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
							span={{ desktop: 5 }}
							className="question-chat-note"
						>
							<Title
								value={note.title}
								size={4}
								element={noteElement}
							/>
							{note.text && (
								<p className="body is-small question-chat-note-text">{note.text}</p>
							)}
							{note.action?.url && (
								<Link
									value={note.action.value}
									url={note.action.url}
									icon={isExternalUrl(note.action.url) ? 'arrow-up-right' : 'arrow-right'}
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
