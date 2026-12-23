'use client';

// Popover is a panel that opens under its button, on a phone as a sheet from the bottom: fields with the buttons that
// finish them, a list to choose from, or what the page shows about the thing the button names, such as the person behind
// a name.
// A consumer whose button already names the panel can hide its head from the tablet up with --popover-head-display
// (none); the title still names the panel for a screen reader. A list can be wider than its button with
// --popover-list-width. Not set, the head shows and a list is as wide as its button.

// 'use client' makes this component also run in the browser: Base UI keeps the panel's place and focus there, and the
// component reads the screen's width there.

import { Popover as BasePopover } from '@base-ui/react/popover';
import type { ReactElement, ReactNode } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';

// How the panel looks:
// panel: the title as a heading over fields, with room around them.
// list: a list to choose from, as wide as its button: the title small and grey over the rows, which run almost to the
// panel's edge, and the buttons under a line.
export type PopoverVariant = 'panel' | 'list';

export type PopoverProps = {
	// Whether the panel is open. The parent keeps track of it, so the page can also open or close it itself.
	open: boolean;
	// Called with whether the panel opens or closes: its button, "Annuleren", Escape, a click beside it or, on a phone, a
	// swipe down.
	onOpenChange: (isOpen: boolean) => void;
	// The one element that opens the panel, such as a tool in a bar: Base UI gives it the panel's behaviour, and the
	// panel opens under it.
	trigger: ReactElement;
	// The heading of the panel ("Link"), or the name of the person it is about.
	title: string;
	// A line under the title, such as the mail address of that person. Defaults to none.
	text?: string;
	// The face of the one person the panel is about, before the title; on a phone large above it, as in Modal. Defaults
	// to none.
	avatar?: AvatarProps;
	// The fields, or what it shows, between the title and the buttons. They stack with the panel's own space between
	// them: put them in directly, not in a wrapper of your own.
	children: ReactNode;
	// The text of the main button ("Toevoegen"). Defaults to none: the panel only shows what it holds, without buttons,
	// and closes with Escape, a click beside it or, on a phone, the sheet's cross.
	confirmLabel?: string;
	// Keeps the main button from being pressed until the fields are complete. Defaults to false.
	isConfirmDisabled?: boolean;
	// Shows a spinner on the main button while its save runs, so it cannot be pressed twice. Defaults to false.
	isConfirmPending?: boolean;
	// Called when the main button is pressed. The panel stays open until the parent closes it.
	onConfirm?: () => void;
	// The text of the button beside the main one that closes the panel and does nothing more. Defaults to 'Annuleren'.
	// Empty for a panel whose fields change things as they are used, so its main button only closes it ("Klaar").
	cancelLabel?: string;
	// One more button, at the start of the row of buttons ("Regel weghalen"); on a phone under the fields, where a
	// dialog keeps such a button. Defaults to none.
	action?: ButtonProps;
	// A short text at the start of the row of buttons, such as how many rows are ticked ("2 gekozen"); not on a phone,
	// whose sheet has the buttons alone. Defaults to none.
	note?: string;
	// The look of the panel (see PopoverVariant). Defaults to panel.
	variant?: PopoverVariant;
	// Extra class names on the panel and on the sheet, for the consumer's own styling of what it puts in.
	className?: string;
};

// The gap between the button and the panel, in pixels (Base UI places the panel in pixels): spacing(s).
const SIDE_OFFSET = 8;

// From the tablet up the panel opens under its button, at its start, and turns to wherever there is room. On a phone it
// is Modal's sheet from the bottom with the same title, line, face, fields and buttons, so Base UI's own popup stays
// closed there and the button only reports that it wants the panel open. After "Annuleren" or Escape Base UI puts the
// focus back on the button; after the main button it stays where that button put it, such as back in the text a link
// went into.
const Popover = ({
	open,
	onOpenChange,
	trigger,
	title,
	text,
	avatar,
	children,
	confirmLabel,
	isConfirmDisabled = false,
	isConfirmPending = false,
	onConfirm,
	cancelLabel = 'Annuleren',
	action,
	note,
	variant = 'panel',
	className,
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
					text={text}
					avatar={avatar}
					confirmLabel={confirmLabel}
					isConfirmDisabled={isConfirmDisabled}
					isConfirmPending={isConfirmPending}
					cancelLabel={cancelLabel}
					onConfirm={onConfirm}
					onClose={() => onOpenChange(false)}
					className={className}
				>
					{children}
					{action && (
						<div>
							<Button {...action} />
						</div>
					)}
				</Modal>
			) : (
				<BasePopover.Portal>
					<BasePopover.Positioner
						className={classNames('popover', `is-${variant}`, className)}
						side="bottom"
						align="start"
						sideOffset={SIDE_OFFSET}
					>
						<BasePopover.Popup
							className="popover-popup"
							data-colorset="white"
						>
							<div className="popover-head">
								{avatar && (
									<Avatar
										src={avatar.src}
										name={avatar.name}
										alt={avatar.alt}
										size={40}
									/>
								)}
								<div className="popover-heading">
									<Title
										text={title}
										size={variant === 'list' ? 'caption' : 4}
										element={BasePopover.Title}
									/>
									{text && <BasePopover.Description className="body is-small popover-text">{text}</BasePopover.Description>}
								</div>
							</div>
							{children}
							{(confirmLabel || action || note) && (
								<div className={classNames('popover-actions', (action || note) && 'has-action')}>
									{note && <p className="body is-small popover-note">{note}</p>}
									{action && <Button {...action} />}
									{confirmLabel && cancelLabel && (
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
									{confirmLabel && (
										<Button
											size="small"
											value={confirmLabel}
											disabled={isConfirmDisabled}
											isPending={isConfirmPending}
											onClick={onConfirm}
										/>
									)}
								</div>
							)}
						</BasePopover.Popup>
					</BasePopover.Positioner>
				</BasePopover.Portal>
			)}
		</BasePopover.Root>
	);
};

export default Popover;
