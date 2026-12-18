// RosterPanel is the panel beside a con's roster for one thing to decide: who stands in a block, or a request to get out.
// From a tablet up it is a card beside the day; on a phone the day takes the
// whole width, so the panel comes up as a sheet.

import type { ReactNode } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';

export type RosterPanelProps = {
	// What it is about ("Zondag 14:00 – 16:00", "Name Surname kan toch niet").
	title: string;
	// The line under the title ("2 van min. 3 · nog 1 nodig").
	text: string;
	// A tag beside the title ("1 tekort", "Vraag"); not on a phone, where the line says it. Defaults to none.
	tag?: TagProps;
	// What the decision needs: who to choose from, what it would leave, a field. They stack with the panel's own space
	// between them: put them in directly, not in a wrapper of your own.
	children: ReactNode;
	// The text of the main button ("Inplannen").
	confirmLabel: string;
	// Keeps the main button from being pressed until something is chosen. Defaults to false.
	isConfirmDisabled?: boolean;
	// Shows a spinner on the main button while its save runs. Defaults to false.
	isConfirmPending?: boolean;
	// Called when the main button is pressed.
	onConfirm: () => void;
	// The other way to decide, beside the main button ("Laten staan"). Defaults to none.
	action?: ButtonProps;
	// Called when the sheet closes on a phone; the card beside the day stays.
	onClose: () => void;
	// Extra class names on the panel and on the sheet, for the consumer's own styling of what it puts in.
	className?: string;
};

const RosterPanel = ({
	title,
	text,
	tag,
	children,
	confirmLabel,
	isConfirmDisabled = false,
	isConfirmPending = false,
	onConfirm,
	action,
	onClose,
	className,
}: RosterPanelProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);

	if (isPhone) {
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
				onClose={onClose}
				className={classNames('roster-panel', className)}
			>
				{children}
			</Modal>
		);
	}

	return (
		<div className={classNames('roster-panel', className)}>
			<Card variant="filled">
				<div className="roster-panel-head">
					<div>
						<Title
							value={title}
							size={4}
							element="h2"
						/>
						<p className="body is-small roster-panel-text">{text}</p>
					</div>
					{tag && (
						<Tag
							{...tag}
							isPill
						/>
					)}
				</div>
				{children}
				<div className="roster-panel-actions">
					{action && (
						<Button
							{...action}
							isWide
						/>
					)}
					<Button
						value={confirmLabel}
						isWide
						disabled={isConfirmDisabled}
						isPending={isConfirmPending}
						onClick={onConfirm}
					/>
				</div>
			</Card>
		</div>
	);
};

export default RosterPanel;
