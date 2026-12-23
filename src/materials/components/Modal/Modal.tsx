'use client';

// Modal is a dialog over the page for a decision that needs a second look: a title, a line that says what happens
// next, what the page puts in it, and two buttons, sometimes a third way out between them, or none when what it holds
// acts by itself; on a phone a sheet from the bottom, its buttons stacked with the main one on top and the way back at
// the bottom. Its cancel button takes the place of the cross where it is the obvious way back: in a yes/no question,
// which holds nothing but its text and its two answers, and in the sheet on a phone. Every other dialog has its cross.
// A dialog about one person shows their face above the title, with the head centred. As a drawer (`isDrawer`) it is a
// panel from the right instead, for a form you fill without leaving the list behind it.
// A consumer can change the room between the parts it puts in with --modal-content-gap; not set, spacing(l).

// 'use client' makes this component also run in the browser: Base UI keeps whether the dialog is open in React state,
// and the component reads the screen's width there.

import { Dialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { useRef } from 'react';
import type { ReactNode } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';

export type ModalProps = {
	// Whether it is open. The parent keeps track of it.
	open: boolean;
	// The question or the action, as the heading ("Samen naar de bios verwijderen?"), or for a drawer what you are
	// adding ("Kosten toevoegen").
	title: string;
	// The line under the title that says what happens next. Every dialog has one: it is there for a decision that
	// needs a second look. A drawer may leave it out, or say where the new row ends up ("Geld › Kosten"). Defaults to
	// none.
	text?: string;
	// The face of the one person the dialog is about, large above the title, which centres the head: someone at a con.
	// Defaults to none.
	avatar?: AvatarProps;
	// What the decision needs, between the title and the buttons: a field, the facts it affects. In a drawer, the
	// form; it scrolls between the heading and the buttons when it is taller than the screen. Its parts stack with the
	// dialog's own space between them: put them in directly, not in a wrapper of your own. Without it, a dialog with a
	// cancel button and a main one is a yes/no question.
	children?: ReactNode;
	// 'danger' makes the main button red, for a dialog that removes or rejects something. Defaults to 'default'.
	variant?: 'default' | 'danger';
	// 'wide' gives a dialog with a row of choice cards more room, such as the kinds of question in "Vraag toevoegen".
	// Defaults to 'default'.
	size?: 'default' | 'wide';
	// Slides in from the right over a list, with a body that scrolls, for a form you fill without leaving the list
	// (a cost in "Geld › Kosten"): the list stays visible behind it, so you see where the new row will land. Defaults to
	// false.
	isDrawer?: boolean;
	// The text of the main button ("Publiceren", "Verwijderen"). Defaults to none: what the dialog holds acts by itself
	// (a "Tellen" on each row), so it has no buttons of its own and closes with its cross. On a phone it stands on top.
	confirmLabel?: string;
	// An icon after the text of the main button, such as a paper plane on "Versturen".
	confirmIcon?: IconName;
	// Keeps the main button from being pressed until the decision is complete, e.g. until "VERWIJDEREN" is typed.
	// Defaults to false.
	isConfirmDisabled?: boolean;
	// Shows a spinner on the main button while its save runs, so it cannot be pressed twice. Defaults to false.
	isConfirmPending?: boolean;
	// The text of the button that closes the dialog without doing anything. Defaults to 'Annuleren'. Empty for a dialog
	// whose main button is the only way on, such as "Terug naar bewerken". On a phone it stands at the bottom.
	cancelLabel?: string;
	// One more way out, between the cancel button and the main one, such as "Niet opslaan" beside "Verder bewerken" and
	// "Opslaan", in the look it names ('outline-danger' for one that throws something away). Defaults to none.
	action?: ButtonProps;
	// Called when the main button is pressed. The dialog stays open until the parent closes it.
	onConfirm?: () => void;
	// Called when it closes: the cross, the cancel button, Escape, a click beside it or, on a phone, a swipe down.
	onClose: () => void;
	// Extra class names on the dialog, for the consumer's own styling.
	className?: string;
};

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
}: ModalProps & { isSheet: boolean }) => {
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

// On a phone the dialog is a sheet from the bottom (Base UI's Drawer): a finger drags it down to close it, it opens
// with the focus on the sheet so the keyboard waits for a tap, and it rises above the keyboard while a field is typed
// in. Its colour reaches on below its bottom edge (a shadow of the sheet's own background, which neither scrolls nor
// shows beside the sheet): a phone's keyboard can leave gaps around it, such as the floating, rounded keyboard of iOS
// 26, and through them the sheet is seen instead of the page. From the tablet up it is a dialog in the middle, which a
// mouse drag must never close. A modal starts closed, so on the built site the switch to the sheet after loading
// changes nothing on screen. The dialog and the drawer open with the focus in their first field, or, without one, on
// their first button: the cross, or the cancel button where it takes the place of the cross.
const Modal = (props: ModalProps) => {
	const {
		open,
		size = 'default',
		isDrawer = false,
		avatar,
		onClose,
		className,
	} = props;
	const isSheet = useMediaQuery(PHONE_QUERY) && !isDrawer;
	const popupRef = useRef<HTMLDivElement>(null);
	const popupClassName = classNames(
		'modal',
		size === 'wide' && 'is-wide',
		isDrawer && 'is-drawer',
		isSheet && 'is-sheet',
		avatar && 'has-avatar',
		className,
	);

	// The first field of what the page put in; without one, true leaves it to Base UI, which picks the first button.
	const findFirstField = () => popupRef.current?.querySelector<HTMLElement>(FIELD_SELECTOR) ?? true;

	// Base UI reports every change of `open`; with no button of its own that opens it, only a close ever comes in.
	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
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
							isSheet={false}
						/>
					</Dialog.Popup>
				</Dialog.Viewport>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default Modal;
