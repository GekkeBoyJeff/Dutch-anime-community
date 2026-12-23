// SidePanel is one thing to look at and decide, beside the list or the roster it comes from: who stands in a block, a
// request to get out, or an expense claim. It is a card beside the list, or a sheet from the bottom where the list
// takes the whole width.

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';

export type SidePanelProps = {
	// What it is about ("Zondag 14:00 – 16:00", "€ 18,99").
	title: string;
	// The line under the title ("2 van min. 3 · nog 1 nodig").
	text: string;
	// A tag beside the title ("1 tekort", "Vraag"); not on the sheet, where the line says it. Defaults to none.
	tag?: TagProps;
	// What the decision needs: who to choose from, what it would leave, a field. They stack with the panel's own space
	// between them: put them in directly, not in a wrapper of your own.
	children: ReactNode;
	// The text of the main button ("Inplannen"). Defaults to none: there is nothing to decide, only to look at.
	confirmLabel?: string;
	// Keeps the main button from being pressed until something is chosen. Defaults to false.
	isConfirmDisabled?: boolean;
	// Shows a spinner on the main button while its save runs. Defaults to false.
	isConfirmPending?: boolean;
	// Called when the main button is pressed.
	onConfirm?: () => void;
	// The other way to decide, beside the main button ("Laten staan"). Defaults to none.
	action?: ButtonProps;
	// Shows it as a sheet instead of a card: the page passes whether its screen has no room for the panel beside its list.
	// Defaults to false.
	isSheet?: boolean;
	// Called when the sheet closes; the card beside the list stays. Defaults to none: a panel that is never a sheet.
	onClose?: () => void;
	// Extra class names on the panel and on the sheet, for the consumer's own styling of what it puts in.
	className?: string;
};

const SidePanel = ({
	title,
	text,
	tag,
	children,
	confirmLabel,
	isConfirmDisabled = false,
	isConfirmPending = false,
	onConfirm,
	action,
	isSheet = false,
	onClose,
	className,
}: SidePanelProps) => {
	if (isSheet) {
		return (
			<Modal
				open
				title={title}
				text={text}
				confirmLabel={confirmLabel}
				cancelLabel=""
				isConfirmDisabled={isConfirmDisabled}
				isConfirmPending={isConfirmPending}
				action={action}
				onConfirm={onConfirm}
				onClose={() => onClose?.()}
				className={classNames('side-panel', className)}
			>
				{children}
			</Modal>
		);
	}

	return (
		<div className={classNames('side-panel', className)}>
			<Card variant="filled">
				<div className="side-panel-head">
					<div>
						<Title
							value={title}
							size={4}
							element="h2"
						/>
						<p className="body is-small side-panel-text">{text}</p>
					</div>
					{tag && (
						<Tag
							{...tag}
							isPill
						/>
					)}
				</div>
				{children}
				{(confirmLabel || action) && (
					<div className="side-panel-actions">
						{action && (
							<Button
								{...action}
								isWide
							/>
						)}
						{confirmLabel && (
							<Button
								value={confirmLabel}
								isWide
								disabled={isConfirmDisabled}
								isPending={isConfirmPending}
								onClick={onConfirm}
							/>
						)}
					</div>
				)}
			</Card>
		</div>
	);
};

export default SidePanel;
