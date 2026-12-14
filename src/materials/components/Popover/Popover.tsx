'use client';

// Popover is a panel with fields that opens under its button, on a phone as a sheet from the bottom.

// 'use client' makes this component also run in the browser: Base UI keeps the panel's place and focus there, and the
// component reads the screen's width there.

import { Popover as BasePopover } from '@base-ui/react/popover';
import type { ReactElement, ReactNode } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';

// One more button in a panel, before its main button.
export type PopoverAction = {
	// Its text ("Regel weghalen").
	value: string;
	// 'text-danger' takes away what the panel is about, in red words at the start of the row; 'outline' leads on from
	// it, with a line beside the main button ("Regel aanpassen").
	variant: 'text-danger' | 'outline';
	onClick: () => void;
};

export type PopoverProps = {
	// Whether the panel is open. The parent keeps track of it, so the page can also open or close it itself.
	open: boolean;
	// Called with whether the panel opens or closes: its button, "Annuleren", Escape, a click beside it or, on a phone, a
	// swipe down.
	onOpenChange: (isOpen: boolean) => void;
	// The one element that opens the panel, such as a tool in a bar: Base UI gives it the panel's behaviour, and the
	// panel opens under it.
	trigger: ReactElement;
	// The heading of the panel ("Link").
	title: string;
	// The fields, between the title and the buttons. They stack with the panel's own space between them: put them in
	// directly, not in a wrapper of your own.
	children: ReactNode;
	// The text of the main button ("Toevoegen").
	confirmLabel: string;
	// Keeps the main button from being pressed until the fields are complete. Defaults to false.
	isConfirmDisabled?: boolean;
	// Called when the main button is pressed. The panel stays open until the parent closes it.
	onConfirm: () => void;
	// The text of the button that closes the panel and does nothing more. Defaults to 'Annuleren'. Empty for a panel
	// whose fields change things as they are used, so its main button only closes it ("Klaar").
	cancelLabel?: string;
	// One more button before the main one (see PopoverAction). On a phone it stands under the fields, where a dialog
	// keeps such a button. Defaults to none.
	action?: PopoverAction;
};

// The gap between the button and the panel, in pixels (Base UI places the panel in pixels): spacing(s).
const SIDE_OFFSET = 8;

// From the tablet up the panel opens under its button, at its start, and turns to wherever there is room. On a phone it
// is Modal's sheet from the bottom with the same title, fields and buttons, so Base UI's own popup stays closed there
// and the button only reports that it wants the panel open. After "Annuleren" or Escape Base UI puts the focus back on
// the button; after the main button it stays where that button put it, such as back in the text a link went into.
const Popover = ({
	open,
	onOpenChange,
	trigger,
	title,
	children,
	confirmLabel,
	isConfirmDisabled = false,
	onConfirm,
	cancelLabel = 'Annuleren',
	action,
}: PopoverProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);

	return (
		<BasePopover.Root
			open={open && !isPhone}
			onOpenChange={onOpenChange}
		>
			<BasePopover.Trigger render={trigger} />

			{isPhone ? (
				<Modal
					open={open}
					title={title}
					confirmLabel={confirmLabel}
					isConfirmDisabled={isConfirmDisabled}
					cancelLabel={cancelLabel}
					onConfirm={onConfirm}
					onClose={() => onOpenChange(false)}
				>
					{children}
					{action && (
						<div>
							<Button
								variant={action.variant}
								value={action.value}
								onClick={action.onClick}
							/>
						</div>
					)}
				</Modal>
			) : (
				<BasePopover.Portal>
					<BasePopover.Positioner
						className="popover"
						side="bottom"
						align="start"
						sideOffset={SIDE_OFFSET}
					>
						<BasePopover.Popup
							className="popover-popup"
							data-colorset="white"
						>
							<Title
								value={title}
								size={4}
								element={BasePopover.Title}
							/>
							{children}
							<div className="popover-actions">
								{action && (
									<Button
										variant={action.variant}
										size={action.variant === 'outline' ? 'small' : undefined}
										value={action.value}
										onClick={action.onClick}
									/>
								)}
								{cancelLabel && (
									<BasePopover.Close
										render={(
											<Button
												variant="outline"
												size="small"
												value={cancelLabel}
											/>
										)}
									/>
								)}
								<Button
									size="small"
									value={confirmLabel}
									disabled={isConfirmDisabled}
									onClick={onConfirm}
								/>
							</div>
						</BasePopover.Popup>
					</BasePopover.Positioner>
				</BasePopover.Portal>
			)}
		</BasePopover.Root>
	);
};

export default Popover;
