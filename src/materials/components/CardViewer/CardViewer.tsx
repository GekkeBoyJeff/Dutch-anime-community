'use client';

// CardViewer is a member card on the full screen ("Groot bekijken"): the card on the yellow background with the soft
// gold rays of "Je kaart staat klaar" on Home, the member's name in the corner and a close button. Tap the card to turn
// it around to the QR code, which is how a member shows it at the DAC stand; "Delen" shares the card's front.

// 'use client' makes this component also run in the browser: it opens as a dialog and shares through the browser.
import { Dialog } from '@base-ui/react/dialog';
import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';

export type CardViewerProps = {
	// Whether the view is open. The parent keeps track of it.
	open: boolean;
	// The member card to show. It always shows at size L and can be tilted and turned.
	card: MemberCardProps;
	// Called with the new state when the view opens or closes (the close button, Escape).
	onOpenChange: (open: boolean) => void;
};

const CardViewer = ({
	open,
	card,
	onOpenChange,
}: CardViewerProps) => {
	const [isCopied, setIsCopied] = useState(false);

	const handleOpenChange = (isOpen: boolean) => {
		setIsCopied(false);
		onOpenChange(isOpen);
	};

	// "Delen" shares what is on the card's front: the name, the rank and the address of the site. Never the back: its QR
	// code is the member's own scan code, and with it anyone could have their card scanned at the stand.
	// It opens the phone's own share sheet (the Web Share API). A browser without one, as most desktop browsers, gets the
	// address on its clipboard, and the button says so.
	const handleShare = async () => {
		const url = `${window.location.origin}/`;

		if (navigator.share) {
			try {
				await navigator.share({
					title: 'Mijn DAC-kaart',
					text: `${card.name} · ${card.rankLabel} bij de Dutch Anime Community`,
					url,
				});
			} catch {
				// Closing the share sheet without choosing anything rejects; nothing to do then.
			}

			return;
		}

		await navigator.clipboard.writeText(url);
		setIsCopied(true);
	};

	// Base UI's Dialog keeps focus inside, locks the page scroll and closes on Escape.
	return (
		<Dialog.Root
			open={open}
			onOpenChange={handleOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Popup
					className="card-viewer"
					data-colorset="primary"
				>
					<div className="card-viewer-top">
						<div>
							<Dialog.Title className="title is-h4 card-viewer-name">{card.name}</Dialog.Title>
							<Dialog.Description className="body is-small card-viewer-handle">{card.handle}</Dialog.Description>
						</div>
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

					<div className="card-viewer-stage">
						{/* A browser cannot turn the screen brightness up, so on a phone the back stands on plain white,
						    for the most contrast a scanner can get. */}
						<MemberCard
							{...card}
							size="l"
							isInteractive
							hasSideSwitch
							dragHint="Tik op de kaart om hem om te draaien"
							backHint="Scherm op vol licht, zodat de scanner hem leest"
						/>
						<Button
							value={isCopied ? 'Link gekopieerd' : 'Delen'}
							variant="secondary"
							size="small"
							icon={isCopied ? 'check' : 'upload'}
							iconPosition="start"
							onClick={handleShare}
						/>
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default CardViewer;
