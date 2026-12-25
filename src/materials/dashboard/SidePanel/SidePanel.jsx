import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';

/**
 * SidePanel is one thing to look at and decide, beside the list or the roster it comes from: who stands in a block, a
 * request to get out, or an expense claim. It is a card beside the list, or a sheet from the bottom where the list
 * takes the whole width.
 */
const SidePanel = ({
	title,
	text,
	tag,
	children,
	confirmLabel,
	isConfirmDisabled = false,
	isConfirmPending = false,
	isSaving = false,
	onConfirm,
	action,
	isSheet = false,
	onClose,
	className,
}) => {
	// Beside the list nothing waits for the promise a button may return, so its failure is dropped here: a save says so
	// in its own toast. As a sheet, Modal waits for it.
	const handlePress = (onPress) => (event) => Promise.resolve(onPress?.(event)).catch(() => undefined);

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
				isSaving={isSaving}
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
								onClick={handlePress(action.onClick)}
							/>
						)}
						{confirmLabel && (
							<Button
								value={confirmLabel}
								isWide
								disabled={isConfirmDisabled}
								isPending={isConfirmPending}
								onClick={handlePress(onConfirm)}
							/>
						)}
					</div>
				)}
			</Card>
		</div>
	);
};

export default SidePanel;
