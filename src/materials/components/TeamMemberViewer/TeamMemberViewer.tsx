'use client';

// TeamMemberViewer is one person of the team on the full screen, opened from "Bekijk ledenkaart" on their card: their
// member card large on a surface in the colour of their rank, with the gold lines of the card around it, who they are
// and what they do beside it, and the way to the previous and the next person of the team. The back of the card, with
// the QR code, stays the member's own, so the card here cannot be turned.

// 'use client' makes this component also run in the browser: it opens as a dialog and listens to the arrow keys.
import { Dialog } from '@base-ui/react/dialog';
import type { KeyboardEvent } from 'react';

import { breakpoints } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import { STAGE_COLORSETS } from '@/materials/components/CardStage/CardStage';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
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
	// Called with the place in items of the person to show next: the previous or the next button, or the arrow keys.
	onValueChange: (value: number) => void;
};

// A phone: narrower than the tablet width. There the buttons to the previous and the next person show only their
// arrow. The static export has no screen, so there it is not a phone.
const PHONE_QUERY = `not all and (min-width: ${breakpoints.tablet})`;

const TeamMemberViewer = ({
	open,
	items,
	value,
	onOpenChange,
	onValueChange,
}: TeamMemberViewerProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);

	const person = items[value];

	if (!person) {
		return null;
	}

	// The team runs round: before the first person comes the last, after the last the first.
	const previousIndex = (value - 1 + items.length) % items.length;
	const nextIndex = (value + 1) % items.length;
	// Both places exist whenever the person does; the fallback only tells TypeScript so.
	const previousName = (items[previousIndex] ?? person).card.name;
	const nextName = (items[nextIndex] ?? person).card.name;
	const { card, role, groupTitle, responsibilities = [] } = person;
	const firstName = card.name.split(' ')[0];
	const hasMoreThanOne = items.length > 1;

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (!hasMoreThanOne) {
			return;
		}

		if (event.key === 'ArrowLeft') {
			onValueChange(previousIndex);
		}

		if (event.key === 'ArrowRight') {
			onValueChange(nextIndex);
		}
	};

	// Base UI's Dialog keeps focus inside, locks the page scroll and closes on Escape.
	return (
		<Dialog.Root
			open={open}
			onOpenChange={onOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Popup
					className={classNames('team-member-viewer', `is-${card.rank}`)}
					data-colorset={STAGE_COLORSETS[card.rank]}
					onKeyDown={handleKeyDown}
				>
					<div className="team-member-viewer-top">
						<p className="body is-small team-member-viewer-place">
							Het team
							<span className="title is-h4 team-member-viewer-count">{value + 1} van {items.length}</span>
						</p>
						<Dialog.Close
							render={(
								<Button
									variant="secondary"
									icon="close"
									ariaLabel="Sluiten"
								/>
							)}
						/>
					</div>

					{/* The key makes the card and the text appear anew for every person, so the change shows. */}
					<Columns
						key={value}
						className="team-member-viewer-main"
					>
						<Column
							span={{
								default: 12,
								desktop: 6,
							}}
							className="team-member-viewer-stage"
						>
							<MemberCard
								{...card}
								size={{
									default: 'm',
									tablet: 'l',
								}}
								className="team-member-viewer-card"
							/>
						</Column>
						<Column
							span={{
								default: 12,
								desktop: 6,
							}}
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
						</Column>
					</Columns>

					{hasMoreThanOne && (
						<div className="team-member-viewer-steps">
							<Button
								variant="secondary"
								icon="arrow-left"
								iconPosition="start"
								value={isPhone ? undefined : previousName}
								ariaLabel={`Vorige: ${previousName}`}
								onClick={() => onValueChange(previousIndex)}
							/>
							<span
								className="team-member-viewer-dots"
								aria-hidden="true"
							>
								{items.map((item, index) => (
									<span
										key={`${item.card.handle}-${index}`}
										className={classNames('team-member-viewer-dot', index === value && 'is-current')}
									/>
								))}
							</span>
							<Button
								variant="secondary"
								icon="arrow-right"
								value={isPhone ? undefined : nextName}
								ariaLabel={`Volgende: ${nextName}`}
								onClick={() => onValueChange(nextIndex)}
							/>
						</div>
					)}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default TeamMemberViewer;
