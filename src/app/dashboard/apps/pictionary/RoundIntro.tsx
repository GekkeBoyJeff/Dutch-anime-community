'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

import { getGenreLabels } from './animeFilters';
import type { PictionaryHint } from './buildHints';
import HintTile from './HintTile';
import { getAnimeFacts, getDisplayTitle } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';

// The start of a round: the anime the player draws, with its cover, and its three hints. They stay closed until the
// player opens them, because the audience may see this screen; the player picks one, or plays without a hint when they
// know something themselves, and 3, 2, 1 comes before the time runs.

export type RoundIntroProps = {
	anime: CatalogAnime;
	// The three hints.
	hints: PictionaryHint[];
	// The place of the hint the player picked, or null.
	chosenHint: number | null;
	// The seconds the round lasts, on the start button.
	roundSeconds: number;
	onPick: (hintIndex: number) => void;
	// Called after 3, 2, 1 with the hint the player draws, or null without one: the time starts.
	onStart: (hintIndex: number | null) => void;
	// Back to the stack for another anime.
	onBack: () => void;
};

// The widest the cover is drawn.
const COVER_SIZE: MediaSize = {
	default: 128,
	tablet: 240,
	desktop: 413,
};

const COUNTDOWN_FROM = 3;

// The count before the time runs, and the hint it is for (null: the player draws something they know themselves).
type RoundCountdown = {
	count: number;
	hintIndex: number | null;
};

const RoundIntro = ({
	anime,
	hints,
	chosenHint,
	roundSeconds,
	onPick,
	onStart,
	onBack,
}: RoundIntroProps) => {
	const [areHintsShown, setAreHintsShown] = useState(false);
	const [countdown, setCountdown] = useState<RoundCountdown | null>(null);
	const countdownHint = countdown?.hintIndex === null || countdown === null ? undefined : hints[countdown.hintIndex];

	// An effect event calls the latest onStart: the page passes a new function on every render, and a new onStart in the
	// effect's list would restart the count.
	const handleCountdownEnd = useEffectEvent((hintIndex: number | null) => onStart(hintIndex));

	useEffect(() => {
		if (countdown === null) {
			return undefined;
		}

		const timer = window.setTimeout(() => {
			if (countdown.count > 1) {
				setCountdown({
					...countdown,
					count: countdown.count - 1,
				});
				return;
			}

			handleCountdownEnd(countdown.hintIndex);
		}, 1000);

		return () => window.clearTimeout(timer);
	}, [countdown]);

	const handleCountdown = (hintIndex: number | null) => setCountdown({
		count: COUNTDOWN_FROM,
		hintIndex,
	});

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
					<div className="round-intro-head">
						<p className="body is-small round-intro-label">{areHintsShown ? 'Kies de hint die je tekent' : 'Drie hints'}</p>
						<Button
							variant="secondary"
							size="small"
							value={areHintsShown ? 'Verberg' : 'Toon hints'}
							icon={areHintsShown ? 'eye-off' : 'eye'}
							iconPosition="start"
							onClick={() => setAreHintsShown(!areHintsShown)}
						/>
					</div>
					<Columns>
						{hints.map((hint, index) => (
							<Column
								key={hint.text}
								span={{
									default: 12,
									tablet: 4,
								}}
							>
								<HintTile
									hint={areHintsShown ? hint : null}
									number={index + 1}
									variant="choice"
									isChosen={index === chosenHint}
									onSelect={() => onPick(index)}
								/>
							</Column>
						))}
					</Columns>
					<div className="round-intro-actions">
						{areHintsShown ? (
							<Button
								value={`Start de ronde · ${roundSeconds} s`}
								icon="play"
								iconPosition="start"
								disabled={chosenHint === null}
								onClick={() => handleCountdown(chosenHint)}
							/>
						) : (
							<Button
								value="Toon hints"
								icon="eye"
								iconPosition="start"
								onClick={() => setAreHintsShown(true)}
							/>
						)}
						<Button
							variant="outline"
							value="Andere anime"
							icon="undo"
							iconPosition="start"
							onClick={onBack}
						/>
						<Button
							variant="text"
							value="Zonder hint spelen"
							icon="edit"
							iconPosition="start"
							onClick={() => handleCountdown(null)}
						/>
					</div>
					<p className="body is-small round-intro-note">
						<Icon name={areHintsShown ? 'list-plus' : 'eye-off'} />
						{areHintsShown ? 'Raadt niemand het? Dan teken je er in de ronde een hint bij.' : 'Kijkt het publiek mee op dit scherm? Draai het weg voor je de hints opent.'}
					</p>
				</Column>
			</Columns>
			{countdown !== null && (
				<div
					className="round-intro-countdown"
					// A screen reader says each number as it changes.
					role="alert"
				>
					<span className="round-intro-count">{countdown.count}</span>
					<p className="body is-large round-intro-drawing">
						{countdownHint ? (
							<>
								Je tekent: <strong>{countdownHint.text}</strong>
							</>
						) : 'Je tekent iets wat je zelf kent'}
					</p>
				</div>
			)}
		</div>
	);
};

export default RoundIntro;
