'use client';

// 'use client' makes this component also run in the browser: Base UI's field keeps whether the control is valid with
// React hooks, which Next.js allows only there.
import { Field as BaseField } from '@base-ui/react/field';

import { classNames } from '@/lib/classNames';

// The label, with the part that stands out in bold.
const FieldLabel = ({
	// The label's text.
	label,
	// The part of it set in bold, or none.
	labelEmphasis,
}) => {
	// Where the bold part starts in the label; -1 when there is none, or the label does not hold it.
	const emphasisStart = labelEmphasis ? label.indexOf(labelEmphasis) : -1;

	return (
		<BaseField.Label className="field-label">
			{emphasisStart < 0 && label}
			{emphasisStart >= 0 && labelEmphasis && (
				<>
					{label.slice(0, emphasisStart)}
					<strong className="field-label-emphasis">{labelEmphasis}</strong>
					{label.slice(emphasisStart + labelEmphasis.length)}
				</>
			)}
		</BaseField.Label>
	);
};

/**
 * Field is one form field: a label, the control, and a hint or an error under it, or as a settings row the label and
 * the hint on the left and the control on the right. It ties those parts together for screen readers (the label points
 * at the control, the hint and error are read with it, and the control is marked invalid) and runs the browser's own
 * checks (required, type="email", minLength …).
 */
const Field = ({
	label,
	labelEmphasis,
	description,
	count,
	error,
	name,
	isInvalid,
	layout = 'stacked',
	className,
	children,
}) => {
	const isRow = layout === 'row';

	return (
		<BaseField.Root
			className={classNames('field', isRow && 'is-row', count && 'has-count', className)}
			name={name}
			invalid={isInvalid}
		>
			{isRow && (
				<span className="field-text">
					{label && (
						<FieldLabel
							label={label}
							labelEmphasis={labelEmphasis}
						/>
					)}
					{description && (
						<BaseField.Description className="field-description">{description}</BaseField.Description>
					)}
				</span>
			)}
			{!isRow && label && (
				<FieldLabel
					label={label}
					labelEmphasis={labelEmphasis}
				/>
			)}
			{count && (
				<span
					className={classNames('field-count', count.value > count.max && 'is-over')}
					aria-hidden="true"
				>
					{`${count.value} / ${count.max}`}
				</span>
			)}
			{children}
			{!isRow && description && (
				<BaseField.Description className="field-description">{description}</BaseField.Description>
			)}
			{error && (
				<BaseField.Error
					className="field-error"
					match={isInvalid || undefined}
				>
					{error}
				</BaseField.Error>
			)}
			{!error && (
				<BaseField.Error
					className="field-error"
					match={isInvalid || undefined}
				/>
			)}
		</BaseField.Root>
	);
};

export default Field;
