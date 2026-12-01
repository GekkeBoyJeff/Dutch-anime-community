'use client';

// CardPanel is your own member card (on "Jij" and on "Start"): the card on its CardStage, which you can tilt and turn
// around to show the QR code at the DAC stand, and a button in the corner that opens it on the full screen (CardViewer).
// On a phone a tap on the card opens the full screen too, where the card is big enough to turn and scan.

// 'use client' makes this component also run in the browser: whether the full screen view is open is React state.
import { useState } from 'react';

import { breakpoints } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import CardStage from '@/materials/components/CardStage/CardStage';
import CardViewer from '@/materials/components/CardViewer/CardViewer';
import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';

export type CardPanelProps = {
	// The signed-in member's own card. It can be tilted and turned around to the QR code on its back.
	card: MemberCardProps;
	// Shows "Voorkant" and "Achterkant" under the card (on "Jij"). Defaults to false.
	hasSideSwitch?: boolean;
};

// A phone: narrower than the tablet width, the same line as bp(tablet, true) in the stylesheets. The static export
// has no screen, so there it is not a phone.
const PHONE_QUERY = `(max-width: calc(${breakpoints.tablet} - 0.02px))`;

const CardPanel = ({
	card,
	hasSideSwitch = false,
}: CardPanelProps) => {
	const [isViewerOpen, setIsViewerOpen] = useState(false);
	const isPhone = useMediaQuery(PHONE_QUERY);

	const handleOpenViewer = () => setIsViewerOpen(true);

	return (
		<div className="card-panel">
			<div className="card-panel-stage">
				<CardStage
					// On a phone a tap opens the full screen view; dragging still turns the card in place.
					card={{
						...card,
						isInteractive: true,
						onTap: isPhone ? handleOpenViewer : undefined,
						hasSideSwitch,
					}}
				/>
				{/* Only the icon shows until the CardStage is hovered; the words are always read by a screen reader. */}
				<Interactive
					className="card-panel-open"
					onClick={handleOpenViewer}
				>
					<Icon name="expand" />
					<span className="card-panel-open-label">Groot bekijken</span>
				</Interactive>
			</div>
			<CardViewer
				open={isViewerOpen}
				items={[{ card }]}
				canTurn
				canShare
				onOpenChange={setIsViewerOpen}
			/>
		</div>
	);
};

export default CardPanel;
