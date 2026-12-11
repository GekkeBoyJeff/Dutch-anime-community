// RoundIntro is the start of a round: the anime the player draws, with its cover and what it is about, its hints, and a
// tile with things the anime is known for that have no picture. The hints and the tile stay closed until the player
// opens them, because the audience may see this screen; with the hints open, the player picks one to draw, with them
// closed they draw something they know themselves.

import { useEffect, useEffectEvent, useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { getGenreLabels } from '@/lib/pictionary/animeFilters';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import HintsHead from '@/materials/dashboard/pictionary/HintsHead/HintsHead';
import HintTile from '@/materials/dashboard/pictionary/HintTile/HintTile';
import type { PictionaryHint } from '@/materials/dashboard/pictionary/HintTile/HintTile';

export type RoundIntroProps = {
	// The anime the player draws.
	anime: CatalogAnime;
	// The hints, each with a picture.
	hints: PictionaryHint[];
	// Things the anime is known for without a picture, on a tile of their own, in Dutch.
	words: string[];
	// What the anime is about, in English from AniList, under its title; null while it loads, empty when there is none.
	text: string | null;
	// The place of the hint the player picked, or null.
	chosenHintIndex: number | null;
	// The seconds the round lasts, on the start button.
	roundSeconds: number;
	// Called with the place of the hint the player taps.
	onPick: (hintIndex: number) => void;
	// Called after 3, 2, 1 with the hint the player draws, or null without one: the time starts.
	onStart: (hintIndex: number | null) => void;
	// Back to the stack for another anime. On a phone only the back arrow in the bar does this.
	onBack: () => void;
};

// The widest the cover is drawn.
const COVER_SIZE: MediaSize = {
	default: 112,
	tablet: 240,
	desktop: 413,
};

const COUNTDOWN_FROM = 3;

// What the head and the sheet ask once the hints show.
const CHOOSE_HINT = 'Kies de hint die je tekent';

// Two hints side by side in the sheet on a phone, three in a row from the tablet up.
const HINT_SPAN: ResponsiveSpan = {
	default: 6,
	tablet: 4,
};

// The hint the count before the time runs is for (null: the player draws something they know themselves).
type RoundCountdownTarget = {
	hintIndex: number | null;
};

type HintChoicesProps = {
	// The hints, each with a picture.
	hints: PictionaryHint[];
	// Things the anime is known for without a picture, on a tile of their own, in Dutch.
	words: string[];
	// Whether the hints show; closed, every tile is a placeholder.
	isShowingHints: boolean;
	// The place of the hint the player picked, or null.
	chosenHintIndex: number | null;
	// Called with the place of the tile the player taps.
	onPick: (hintIndex: number) => void;
};

// The hints to pick from and the tile with the words that have no picture: in the screen's column from the tablet up,
// in the sheet on a phone.
const HintChoices = ({
	hints,
	words,
	isShowingHints,
	chosenHintIndex,
	onPick,
}: HintChoicesProps) => (
	<Columns className="hint-choices">
		{hints.map((hint, index) => (
			<Column
				key={hint.text}
				span={HINT_SPAN}
			>
				<HintTile
					hint={isShowingHints ? hint : null}
					number={index + 1}
					variant="choice"
					isChosen={isShowingHints && index === chosenHintIndex}
					onSelect={isShowingHints ? () => onPick(index) : undefined}
				/>
			</Column>
		))}
		{words.length > 0 && (
			<Column span={HINT_SPAN}>
				<div className="hint-choices-words">
					<p className="body is-small hint-choices-words-label">Goed om te weten</p>
					{isShowingHints ? (
						<ul className="body is-small hint-choices-words-list">
							{words.map((word) => (
								<li key={word}>{word}</li>
							))}
						</ul>
					) : (
						<span className="hint-choices-words-lines">
							<Skeleton />
							<Skeleton width="55%" />
						</span>
					)}
				</div>
			</Column>
		)}
	</Columns>
);

type RoundCountdownProps = {
	// The hint the player draws, or undefined while they draw something they know themselves.
	hint: PictionaryHint | undefined;
	// Called after 3, 2, 1: the time starts.
	onEnd: () => void;
};

// The count 3, 2, 1 over the whole screen before the time runs, with what the player draws.
const RoundCountdown = ({
	hint,
	onEnd,
}: RoundCountdownProps) => {
	const [count, setCount] = useState(COUNTDOWN_FROM);
	// An effect event calls the latest onEnd: RoundIntro passes a new function on every render, and a new onEnd in the
	// effect's list would restart the count.
	const handleEnd = useEffectEvent(() => onEnd());

	useEffect(() => {
		const timer = window.setTimeout(() => {
			if (count > 1) {
				setCount(count - 1);
				return;
			}

			handleEnd();
		}, 1000);

		return () => window.clearTimeout(timer);
	}, [count]);

	return (
		<div
			className="round-intro-countdown"
			// A screen reader says each number as it changes.
			role="alert"
		>
			<Title
				text={String(count)}
				size="jumbo"
				element="span"
			/>
			<p className="body is-large round-intro-drawing">
				{hint ? (
					<>
						Je tekent: <strong>{hint.text}</strong>
					</>
				) : 'Je tekent iets wat je zelf kent'}
			</p>
		</div>
	);
};

// What the head above the hints says. On a phone the picked hint is in the sheet, not on the screen, so the head says
// which one it is.
const getHintsHeadValue = (isChoiceNeeded: boolean, isPhone: boolean, chosenHintIndex: number | null): string => {
	if (!isChoiceNeeded) {
		return 'Hints';
	}

	if (isPhone && chosenHintIndex !== null) {
		return `Je tekent hint ${chosenHintIndex + 1}`;
	}

	return CHOOSE_HINT;
};

type RoundIntroDescriptionProps = {
	// What the anime is about, in English; null while it loads, empty when there is none.
	text: string | null;
};

// What the anime is about, cut to a few lines; a tap shows it whole. Lines of placeholder while it loads.
const RoundIntroDescription = ({ text }: RoundIntroDescriptionProps) => {
	const [isTextOpen, setIsTextOpen] = useState(false);

	return (
		<p
			className={classNames(
				'body is-small round-intro-description',
				text === null && 'is-loading',
				isTextOpen && 'is-open',
			)}
		>
			{text === null && (
				<>
					<Skeleton />
					<Skeleton width="70%" />
				</>
			)}
			{text && (
				<Interactive
					ariaExpanded={isTextOpen}
					onClick={() => setIsTextOpen(!isTextOpen)}
				>
					<span
						className="round-intro-description-text"
						lang="en"
					>
						{text}
					</span>
				</Interactive>
			)}
		</p>
	);
};

const RoundIntro = ({
	anime,
	hints,
	words,
	text,
	chosenHintIndex,
	roundSeconds,
	onPick,
	onStart,
	onBack,
}: RoundIntroProps) => {
	// The page renders in the browser only (the dashboard waits for the session), so the width is known at once.
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [isShowingHints, setIsShowingHints] = useState(false);
	const [isHintsSheetOpen, setIsHintsSheetOpen] = useState(false);
	const [countdown, setCountdown] = useState<RoundCountdownTarget | null>(null);
	const countdownHint = countdown && countdown.hintIndex !== null ? hints[countdown.hintIndex] : undefined;
	// With the hints open the player draws one of them; an anime whose hints all lack a picture has none to pick.
	const isChoiceNeeded = isShowingHints && hints.length > 0;

	const handleHintsToggle = () => {
		setIsHintsSheetOpen(!isShowingHints);
		setIsShowingHints(!isShowingHints);
	};

	return (
		<div className="round-intro">
			<Columns>
				<Column
					span={4}
					className="round-intro-cover"
				>
					{anime.picture ? (
						<Media
							src={anime.picture}
							alt=""
							ratio="2by3"
							size={COVER_SIZE}
						/>
					) : (
						<PhotoPlaceholder
							ratio="2by3"
							size={COVER_SIZE}
						/>
					)}
				</Column>
				<Column
					span={8}
					className="round-intro-anime"
				>
					<p className="body is-small round-intro-eyebrow">Jij tekent</p>
					<Title
						text={getDisplayTitle(anime)}
						size={1}
					/>
					<p className="body round-intro-facts">{getAnimeFacts(anime)}</p>
					<RoundIntroDescription text={text} />
					<div className="round-intro-genres">
						{getGenreLabels(anime).map((genre) => (
							<Tag
								key={genre}
								value={genre}
								isPill
							/>
						))}
					</div>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
					className="round-intro-hints"
				>
					<HintsHead
						value={getHintsHeadValue(isChoiceNeeded, isPhone, chosenHintIndex)}
						isShowingHints={isShowingHints}
						onHintsToggle={handleHintsToggle}
					/>
					{!isPhone && (
						<HintChoices
							hints={hints}
							words={words}
							isShowingHints={isShowingHints}
							chosenHintIndex={chosenHintIndex}
							onPick={onPick}
						/>
					)}
					<div className="round-intro-actions">
						<Button
							value={`Start de ronde · ${roundSeconds} s`}
							icon="play"
							iconPosition="start"
							disabled={isChoiceNeeded && chosenHintIndex === null}
							onClick={() => setCountdown({ hintIndex: isChoiceNeeded ? chosenHintIndex : null })}
						/>
						<Button
							variant="outline"
							value="Andere anime"
							icon="undo"
							iconPosition="start"
							className="round-intro-back is-hidden"
							onClick={onBack}
						/>
					</div>
				</Column>
			</Columns>
			<Modal
				open={isPhone && isHintsSheetOpen}
				title={CHOOSE_HINT}
				confirmLabel="Klaar"
				cancelLabel=""
				onConfirm={() => setIsHintsSheetOpen(false)}
				onClose={() => setIsHintsSheetOpen(false)}
			>
				<HintChoices
					hints={hints}
					words={words}
					isShowingHints={isShowingHints}
					chosenHintIndex={chosenHintIndex}
					onPick={onPick}
				/>
			</Modal>
			{countdown !== null && (
				<RoundCountdown
					hint={countdownHint}
					onEnd={() => onStart(countdown.hintIndex)}
				/>
			)}
		</div>
	);
};

export default RoundIntro;
