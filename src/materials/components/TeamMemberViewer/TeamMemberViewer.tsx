'use client';

// TeamMemberViewer is one person of the team on the full screen, opened from "Bekijk ledenkaart" on their card: their
// member card large on a surface in the colour of their rank, with the gold lines of the card around it, who they are
// and what they do beside it, and at the foot the faces of the whole team to go to anyone, with an arrow on each side.
// The card tilts towards the pointer in 3D, going to another person turns it over its edge to the next card, and the
// surface flows into the colour of the next rank. Its back, with the QR code, stays the member's own, so it cannot be
// turned round here. The view fits the screen and never scrolls.

// 'use client' makes this component also run in the browser: it opens as a dialog, listens to the arrow keys and
// measures the room for the card.
import { Dialog } from '@base-ui/react/dialog';
import { useState } from 'react';
import type { AnimationEvent, KeyboardEvent } from 'react';

import { classNames } from '@/lib/classNames';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import { STAGE_COLORSETS } from '@/materials/components/CardStage/CardStage';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { ResponsiveMemberCardSize } from '@/materials/components/MemberCard/MemberCard';
import { hasOwnName } from '@/materials/components/TeamMember/TeamMember';
import type { TeamMemberPerson } from '@/materials/components/TeamMember/TeamMember';

export type TeamMemberViewerProps = {
	// Whether the view is open. The parent keeps track of it.
	open: boolean;
	// The people to go through, in the order of the team.
	items: TeamMemberPerson[];
	// Which of the people shows, as their place in items (0 is the first).
	value: number;
	// Called with the new state when the view opens or closes (the close button, Escape).
	onOpenChange: (open: boolean) => void;
	// Called with the place in items of the person to show next: a face at the foot, the arrows beside them, or the
	// arrow keys.
	onValueChange: (value: number) => void;
};

// Which way the team was gone through last, so the cards and the text move that way.
type TeamMemberStep = 'next' | 'previous';

// The card that turns away while the next one turns in.
type LeavingCard = {
	person: TeamMemberPerson;
	step: TeamMemberStep;
};

// The width of the photo file in a face at the foot, as wide as the face of the person who shows.
const FACE_SIZE = 56;

// The card is size M on a phone and L from a tablet up; it only gets smaller when the screen has no room for it.
const CARD_SIZE: ResponsiveMemberCardSize = {
	default: 'm',
	tablet: 'l',
};

// Where a card comes in from, in degrees: on its edge, so it turns over that edge to its front. Going on, the card
// comes from the right and the old one turns away to the left; going back the other way round.
const TURN_IN: Record<TeamMemberStep, number> = {
	next: -90,
	previous: 90,
};

// Keeps the card inside the room it has, so the view never scrolls: it measures the stage and shrinks the card when the
// card is taller or wider than the stage, never larger than its own size. React calls this with the stage when it
// appears, and the function it returns when the stage goes.
const fitCardToStage = (stage: HTMLDivElement | null) => {
	if (!stage) {
		return undefined;
	}

	const fit = () => {
		const card = stage.querySelector<HTMLElement>('.team-member-viewer-card');

		if (!card) {
			return;
		}

		const scale = Math.min(1, stage.clientHeight / card.offsetHeight, stage.clientWidth / card.offsetWidth);
		stage.style.setProperty('--team-member-viewer-fit', String(scale));
	};
	const observer = new ResizeObserver(fit);

	observer.observe(stage);

	return () => observer.disconnect();
};

// Keeps the face of the person who shows in view when the row of faces is wider than the screen (a large team on a
// phone). React calls this when that face becomes the current one.
const scrollFaceIntoView = (face: HTMLButtonElement | null) => {
	face?.scrollIntoView({
		block: 'nearest',
		inline: 'center',
		behavior: 'smooth',
	});
};

const TeamMemberViewer = ({
	open,
	items,
	value,
	onOpenChange,
	onValueChange,
}: TeamMemberViewerProps) => {
	const [step, setStep] = useState<TeamMemberStep>('next');
	const [leavingCard, setLeavingCard] = useState<LeavingCard>();

	const person = items[value];

	if (!person) {
		return null;
	}

	// The team runs round: before the first person comes the last, after the last the first.
	const previousIndex = (value - 1 + items.length) % items.length;
	const nextIndex = (value + 1) % items.length;
	const { card, role, groupTitle, responsibilities = [] } = person;
	const firstName = card.name.split(' ')[0];
	const hasMoreThanOne = items.length > 1;

	// Goes to the person at that place: the card turns over the way the team was gone through.
	const handleGoTo = (index: number, newStep: TeamMemberStep) => {
		if (index === value) {
			return;
		}

		setStep(newStep);
		setLeavingCard({
			person,
			step: newStep,
		});
		onValueChange(index);
	};

	// A face further on in the row turns the card on; one before it turns the card back.
	const handleFaceClick = (index: number) => () => {
		handleGoTo(index, index > value ? 'next' : 'previous');
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (!hasMoreThanOne) {
			return;
		}

		if (event.key === 'ArrowLeft') {
			handleGoTo(previousIndex, 'previous');
		}

		if (event.key === 'ArrowRight') {
			handleGoTo(nextIndex, 'next');
		}
	};

	// Only the end of the card's own turn counts, not an animation on the card inside it.
	const handleLeavingEnd = (event: AnimationEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget) {
			setLeavingCard(undefined);
		}
	};

	// A card still turning away when the view closes must not turn away again when it opens.
	const handleOpenChange = (isOpen: boolean) => {
		setLeavingCard(undefined);
		onOpenChange(isOpen);
	};

	// Base UI's Dialog keeps focus inside, locks the page scroll and closes on Escape.
	return (
		<Dialog.Root
			open={open}
			onOpenChange={handleOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Popup
					className={classNames('team-member-viewer', `is-${card.rank}`, `is-${step}`)}
					data-colorset={STAGE_COLORSETS[card.rank]}
					onKeyDown={handleKeyDown}
				>
					<div className="team-member-viewer-top">
						<p className="body is-small team-member-viewer-place">
							Het team
							<span
								key={value}
								className="title is-h4 team-member-viewer-count"
							>
								{value + 1} van {items.length}
							</span>
						</p>
						<Dialog.Close
							render={(
								<Button
									variant="secondary"
									icon="close"
									ariaLabel="Sluiten"
									className="team-member-viewer-button"
								/>
							)}
						/>
					</div>

					{/* The card and the text stand side by side when the screen is wider than tall, and under each other
					    when it is taller, so both always fit. That follows the shape of the screen, not its width, which is
					    why this is not a Columns row. */}
					<div className="team-member-viewer-main">
						<div
							ref={fitCardToStage}
							className="team-member-viewer-stage"
						>
							{/* First the old card turns away to its edge; then the new one turns in from the other side of that
							    edge, so it looks like one card turning over to the next person. Each has its own key, so its
							    animation plays anew. */}
							{leavingCard ? (
								<div
									key={`leaving-${value}`}
									className={classNames('team-member-viewer-card', 'is-leaving', `is-${leavingCard.step}`)}
									aria-hidden="true"
									onAnimationEnd={handleLeavingEnd}
								>
									<MemberCard
										{...leavingCard.person.card}
										size={CARD_SIZE}
										className="team-member-viewer-member-card"
									/>
								</div>
							) : (
								<div
									key={value}
									className="team-member-viewer-card"
								>
									<MemberCard
										{...card}
										size={CARD_SIZE}
										isInteractive
										canTurn={false}
										turnIn={TURN_IN[step]}
										className="team-member-viewer-member-card"
									/>
								</div>
							)}
						</div>

						{/* The key makes the text come in anew for every person: each line a moment after the one above it,
						    from the side the card turns from. */}
						<div
							key={value}
							className="team-member-viewer-text"
						>
							{role && (
								<p className="body team-member-viewer-role">
									{role}
									{groupTitle && <span className="team-member-viewer-group">· {groupTitle}</span>}
								</p>
							)}
							<Dialog.Title className="title is-h1 team-member-viewer-name">{card.name}</Dialog.Title>
							{hasOwnName(card) && (
								<Dialog.Description className="body is-large team-member-viewer-handle">{card.handle}</Dialog.Description>
							)}
							{responsibilities.length > 0 && (
								<div className="team-member-viewer-duties">
									<p className="body is-caption team-member-viewer-label">Wat {firstName} doet</p>
									<ul className="team-member-viewer-list">
										{responsibilities.map((responsibility) => (
											<li
												key={responsibility}
												className="body is-large team-member-viewer-item"
											>
												{responsibility}
											</li>
										))}
									</ul>
								</div>
							)}
						</div>
					</div>

					{hasMoreThanOne && (
						<div className="team-member-viewer-steps">
							<Button
								variant="secondary"
								icon="arrow-left"
								ariaLabel="Vorige"
								onClick={() => handleGoTo(previousIndex, 'previous')}
								className="team-member-viewer-button team-member-viewer-arrow"
							/>
							<div
								className="team-member-viewer-faces"
								role="group"
								aria-label="Het team"
							>
								{items.map((item, index) => (
									<Interactive
										key={`${item.card.handle}-${index}`}
										ref={index === value ? scrollFaceIntoView : undefined}
										ariaLabel={item.card.name}
										ariaCurrent={index === value ? 'step' : undefined}
										onClick={handleFaceClick(index)}
										className={classNames('team-member-viewer-face', `is-${item.card.rank}`, index === value && 'is-current')}
									>
										<span className="team-member-viewer-ring" />
										<Media
											variant="plain"
											src={item.card.photoUrl || AMELIA_PHOTO}
											alt=""
											size={FACE_SIZE}
											ratio="1by1"
											className="team-member-viewer-photo"
										/>
									</Interactive>
								))}
							</div>
							<Button
								variant="secondary"
								icon="arrow-right"
								ariaLabel="Volgende"
								onClick={() => handleGoTo(nextIndex, 'next')}
								className="team-member-viewer-button team-member-viewer-arrow"
							/>
						</div>
					)}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default TeamMemberViewer;
