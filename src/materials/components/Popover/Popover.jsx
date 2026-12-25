'use client';

// 'use client' makes this component also run in the browser: Base UI keeps the panel's place and focus there, and the
// component reads the screen's width there.

import { Popover as BasePopover } from '@base-ui/react/popover';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';

// The gap between the button and the panel, in pixels (Base UI places the panel in pixels): spacing(s).
const SIDE_OFFSET = 8;

/**
 * Popover is a panel that opens under its button, on a phone as a sheet from the bottom: fields with the buttons that
 * finish them, a list to choose from, or what the page shows about the thing the button names, such as the person
 * behind a name.
 * A consumer whose button already names the panel can hide its head from the tablet up with --popover-head-display
 * (none); the title still names the panel for a screen reader. A list can be wider than its button with
 * --popover-list-width. Not set, the head shows and a list is as wide as its button.
 *
 * From the tablet up the panel opens under its button, at its start, and turns to wherever there is room. On a phone it
 * is Modal's sheet from the bottom with the same title, line, face, fields and buttons, so Base UI's own popup stays
 * closed there and the button only reports that it wants the panel open. After "Annuleren" or Escape Base UI puts the
 * focus back on the button; after the main button it stays where that button put it, such as back in the text a link
 * went into.
 */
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
}) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	// From the tablet up nothing waits for the promise the main button may return, so its failure is dropped here: a
	// save says so in its own toast. On a phone, Modal waits for it.
	const handleConfirm = (event) => Promise.resolve(onConfirm?.(event)).catch(() => undefined);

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
											onClick={handleConfirm}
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
