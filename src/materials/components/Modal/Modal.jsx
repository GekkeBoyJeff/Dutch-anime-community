'use client';

// 'use client' makes this component also run in the browser: Base UI keeps whether the dialog is open in React state,
// and the component reads the screen's width there.

import { Dialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { useRef } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';

// The title, the line under it, what the page puts in, and the buttons: the same inside the sheet on a phone and the
// dialog elsewhere. Base UI's Drawer uses Dialog's own title, description and close, so these parts serve both. The
// buttons stand in the order a row reads (cancel, the third way out, the main one); the sheet stacks them the other
// way round, so the main button is on top.
const ModalBody = ({
	title,
	text,
	avatar,
	children,
	variant = 'default',
	confirmLabel,
	confirmIcon,
	isConfirmDisabled = false,
	isConfirmPending = false,
	cancelLabel = 'Annuleren',
	action,
	onConfirm,
	isSheet,
}) => {
	// The cancel button is the obvious way back in a yes/no question, which shows nothing else to look at, and in a
	// sheet, where it stands full width at the bottom; a dialog with fields or facts in it keeps the cross beside it.
	const hasCancelButton = Boolean(confirmLabel && cancelLabel);
	const hasCross = !hasCancelButton || (Boolean(children) && !isSheet);

	return (
		<>
			<div className="modal-head">
				<div className="modal-heading">
					{avatar && (
						<Avatar
							src={avatar.src}
							name={avatar.name}
							alt={avatar.alt}
							size={64}
						/>
					)}
					<Dialog.Title className="modal-title">{title}</Dialog.Title>
					{text && (
						<Dialog.Description className="modal-description">{text}</Dialog.Description>
					)}
				</div>
				{hasCross && (
					<Dialog.Close
						render={(
							<Button
								variant="secondary"
								icon="close"
								ariaLabel="Sluiten"
							/>
						)}
					/>
				)}
			</div>

			{children && <div className="modal-content">{children}</div>}

			{confirmLabel && (
				<div className="modal-actions">
					{cancelLabel && (
						<Dialog.Close
							render={(
								<Button
									variant="outline"
									value={cancelLabel}
								/>
							)}
						/>
					)}
					{action && <Button {...action} />}
					<Button
						variant={variant === 'danger' ? 'danger' : 'primary'}
						value={confirmLabel}
						icon={confirmIcon}
						iconPosition="end"
						disabled={isConfirmDisabled}
						isPending={isConfirmPending}
						onClick={onConfirm}
					/>
				</div>
			)}
		</>
	);
};

// The fields a dialog can open with the focus in, so typing can start at once: a text field, a text area or a select,
// never a hidden input, such as the ones Base UI keeps beside its checkboxes and selects for a form, or a file input
// behind its button.
const FIELD_SELECTOR = '.modal-content :is(input:not([type="hidden"], [hidden], [aria-hidden="true"], [tabindex="-1"], :disabled), textarea:not(:disabled), [role="combobox"])';

/**
 * Modal is a dialog over the page for a decision that needs a second look: a title, a line that says what happens
 * next, what the page puts in it, and two buttons, sometimes a third way out between them, or none when what it holds
 * acts by itself; on a phone a sheet from the bottom, its buttons stacked with the main one on top and the way back at
 * the bottom. Its cancel button takes the place of the cross where it is the obvious way back: in a yes/no question,
 * which holds nothing but its text and its two answers, and in the sheet on a phone. Every other dialog has its cross.
 * A dialog about one person shows their face above the title, with the head centred. As a drawer (`isDrawer`) it is a
 * panel from the right instead, for a form you fill without leaving the list behind it.
 * A consumer can change the room between the parts it puts in with --modal-content-gap; not set, spacing(l).
 *
 * On a phone the dialog is a sheet from the bottom (Base UI's Drawer): a finger drags it down to close it, it opens
 * with the focus on the sheet so the keyboard waits for a tap, and it rises above the keyboard while a field is typed
 * in. Its colour reaches on below its bottom edge (a shadow of the sheet's own background, which neither scrolls nor
 * shows beside the sheet): a phone's keyboard can leave gaps around it, such as the floating, rounded keyboard of iOS
 * 26, and through them the sheet is seen instead of the page. From the tablet up it is a dialog in the middle, which a
 * mouse drag must never close. A modal starts closed, so on the built site the switch to the sheet after loading
 * changes nothing on screen. The dialog and the drawer open with the focus in their first field, or, without one, on
 * their first button: the cross, or the cancel button where it takes the place of the cross.
 *
 * While a save of the dialog runs, every way to close does nothing, so it cannot be opened again with the values from
 * before that save and write them back over it.
 */
const Modal = (props) => {
	const {
		open,
		size = 'default',
		isDrawer = false,
		avatar,
		isSaving = false,
		action,
		onConfirm,
		onClose,
		className,
	} = props;
	const isSheet = useMediaQuery(PHONE_QUERY) && !isDrawer;
	const popupRef = useRef(null);
	// The promises a press of the main button or the action returned that have not settled, such as saves, counted at
	// the press itself: the mutation's isPending reaches the dialog only a moment later, after the browser's next task.
	const runningSaves = useRef(0);
	const popupClassName = classNames(
		'modal',
		size === 'wide' && 'is-wide',
		isDrawer && 'is-drawer',
		isSheet && 'is-sheet',
		avatar && 'has-avatar',
		className,
	);

	// The first field of what the page put in; without one, true leaves it to Base UI, which picks the first button.
	const findFirstField = () => popupRef.current?.querySelector(FIELD_SELECTOR) ?? true;

	// Calls what a button does with the press. When that returns a promise, such as a save, it counts until it settles.
	// A failure is caught here, because a save says so in its own toast; the dialog stays open with what was typed.
	const watchSave = (onPress) => (event) => {
		const save = onPress?.(event);

		if (typeof save?.then !== 'function') {
			return;
		}

		const handleDone = () => {
			runningSaves.current -= 1;
		};

		runningSaves.current += 1;
		save.then(handleDone, handleDone);
	};
	const buttons = {
		onConfirm: watchSave(onConfirm),
		action: action && {
			...action,
			onClick: watchSave(action.onClick),
		},
	};

	// Base UI reports every change of `open`; with no button of its own that opens it, only a close ever comes in.
	const handleOpenChange = (isOpen) => {
		if (!isOpen && !isSaving && runningSaves.current === 0) {
			onClose();
		}
	};

	if (isSheet) {
		return (
			<Drawer.Root
				open={open}
				onOpenChange={handleOpenChange}
			>
				<Drawer.VirtualKeyboardProvider>
					<Drawer.Portal>
						<Drawer.Backdrop className="modal-backdrop" />

						<Drawer.Viewport className="modal-sheet-viewport">
							<Drawer.Popup
								className={popupClassName}
								data-colorset="white"
							>
								<ModalBody
									{...props}
									{...buttons}
									isSheet
								/>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.VirtualKeyboardProvider>
			</Drawer.Root>
		);
	}

	return (
		<Dialog.Root
			open={open}
			onOpenChange={handleOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Backdrop className="modal-backdrop" />

				<Dialog.Viewport className="modal-viewport">
					<Dialog.Popup
						ref={popupRef}
						className={popupClassName}
						data-colorset="white"
						initialFocus={findFirstField}
					>
						<ModalBody
							{...props}
							{...buttons}
							isSheet={false}
						/>
					</Dialog.Popup>
				</Dialog.Viewport>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default Modal;
