// PictionaryPublicScreen is what the audience sees on the "Publieksscherm": the setup card until it is in full screen,
// "Raad de anime!" between rounds, the drawing as it is made, and the answer with DAC's stamp; never the hints. When
// the game's window closes, a line on top says so.

import { formatRoundOutcome, getRoundOutcomeTone } from '@/lib/pictionary/formatRoundOutcome';
import type { RoundAnswer } from '@/lib/pictionary/formatRoundOutcome';
import type { PublicScreenState } from '@/lib/pictionary/publicScreen';
import type { DrawingStroke, PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import DrawingView from '@/materials/dashboard/pictionary/DrawingView/DrawingView';
import RoundStamp from '@/materials/dashboard/pictionary/RoundStamp/RoundStamp';

export type PictionaryPublicScreenProps = {
	// What the game says the audience sees now; waiting until it has said anything.
	state: PublicScreenState;
	// The line being drawn now, drawn over the drawing; null between lines.
	live: DrawingStroke | null;
	// Whether the game in the other window answers.
	isConnected: boolean;
	// Whether the game was there and is gone: its window closed, or it stopped answering.
	hasGameLeft: boolean;
	// Whether the window is in full screen: then it waits with "Raad de anime!" instead of the setup card.
	isFullScreen: boolean;
	// Asks the browser for full screen ("Volledig scherm").
	onFullScreen: () => void;
};

// The widest DAC's logo and Amelia are drawn.
const LOGO_SIZE = 96;
const AMELIA_SIZE = 240;

type PublicScreenSetupProps = {
	// Whether the game in the other window answers.
	isConnected: boolean;
	// Asks the browser for full screen.
	onFullScreen: () => void;
};

// The card the host sees when the window opens: what to do with it, full screen, and whether the game answers.
const PublicScreenSetup = ({
	isConnected,
	onFullScreen,
}: PublicScreenSetupProps) => (
	<div className="pictionary-public-screen-setup">
		<span className="pictionary-public-screen-icon">
			<Icon name="monitor" />
		</span>
		<Title
			text="Publieksscherm"
			size={2}
			element="h1"
		/>
		<p className="body pictionary-public-screen-text">
			Sleep dit venster naar de beamer of het grote scherm en zet het op volledig scherm. Het publiek ziet hier alleen de tekening.
		</p>
		<Button
			variant="text"
			value="Volledig scherm"
			icon="expand"
			iconPosition="start"
			onClick={onFullScreen}
		/>
		{isConnected ? (
			<Tag
				value="Verbonden met Anime Pictionary in je andere venster"
				tone="good"
				isPill
			/>
		) : (
			<Tag
				value="Open Anime Pictionary in je andere venster"
				isPill
			/>
		)}
	</div>
);

// Between rounds: DAC's logo, "Raad de anime!" and Amelia peeking from the corner.
const PublicScreenWaiting = () => (
	<div className="pictionary-public-screen-waiting">
		<Media
			variant="plain"
			src="/media/dac-logo-cutout.svg"
			alt="DAC"
			size={LOGO_SIZE}
			ratio="1by1"
			mode="fit"
			className="pictionary-public-screen-logo"
		/>
		<p className="body is-large pictionary-public-screen-app">Anime Pictionary</p>
		<Title
			text="Raad de anime!"
			size="jumbo"
			element="h1"
		/>
		<p className="body is-large pictionary-public-screen-text">Zo meteen tekent iemand iets uit een anime. Weet jij welke?</p>
		<Media
			variant="plain"
			src="/media/amelia-gluurt.webp"
			alt=""
			size={AMELIA_SIZE}
			ratio="1by1"
			className="pictionary-public-screen-amelia"
		/>
	</div>
);

type PublicScreenAnswerProps = {
	// The finished drawing.
	drawing: PictionaryDrawing;
	// How the round ended, with the event and the day for the stamp.
	answer: RoundAnswer;
};

// After a round: the drawing beside how fast it was guessed, which anime it was, and DAC's stamp.
const PublicScreenAnswer = ({
	drawing,
	answer,
}: PublicScreenAnswerProps) => (
	<div className="pictionary-public-screen-answer">
		<div className="pictionary-public-screen-paper">
			<DrawingView drawing={drawing} />
		</div>
		<div className="pictionary-public-screen-solution">
			<Tag
				value={formatRoundOutcome(answer.guessedAfterSeconds)}
				tone={getRoundOutcomeTone(answer.guessedAfterSeconds)}
				isPill
			/>
			<p className="body is-large pictionary-public-screen-text">Het was</p>
			<Title
				text={answer.title}
				size="jumbo"
				element="h1"
			/>
			<RoundStamp
				eventName={answer.eventName}
				day={answer.day}
				size="l"
			/>
		</div>
	</div>
);

const PictionaryPublicScreen = ({
	state,
	live,
	isConnected,
	hasGameLeft,
	isFullScreen,
	onFullScreen,
}: PictionaryPublicScreenProps) => {
	const isWaiting = state.phase === 'waiting';

	return (
		<div
			className="pictionary-public-screen"
			data-colorset="white"
		>
			{isWaiting && !isFullScreen && (
				<PublicScreenSetup
					isConnected={isConnected}
					onFullScreen={onFullScreen}
				/>
			)}
			{isWaiting && isFullScreen && <PublicScreenWaiting />}
			{state.phase === 'drawing' && (
				<div className="pictionary-public-screen-drawing">
					<DrawingView
						drawing={{
							...state.drawing,
							live,
						}}
					/>
				</div>
			)}
			{state.phase === 'answer' && (
				<PublicScreenAnswer
					drawing={state.drawing}
					answer={state.answer}
				/>
			)}
			{hasGameLeft && (
				<p
					className="body is-small pictionary-public-screen-closed"
					// A screen reader says it as soon as it appears.
					role="status"
				>
					<Icon name="eye-off" />
					Het tekenvenster is dicht. Open Anime Pictionary opnieuw in het dashboard.
				</p>
			)}
		</div>
	);
};

export default PictionaryPublicScreen;
