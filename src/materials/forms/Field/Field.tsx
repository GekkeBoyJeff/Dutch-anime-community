'use client';

// Field is one form field: a label, the control, and a hint or an error under it, or as a settings row the label and
// the hint on the left and the control on the right. It ties those parts together for screen readers (the label points
// at the control, the hint and error are read with it, and the control is marked invalid) and runs the browser's own
// checks (required, type="email", minLength …).

// 'use client' makes this component also run in the browser: Base UI's field keeps whether the control is valid with
// React hooks, which Next.js allows only there.
import { Field as BaseField } from '@base-ui/react/field';
import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

// How a field is laid out: 'stacked', the label above the control and the hint or error under it; or 'row', a settings
// row with the label and the hint on the left and the control on the right, between two hairlines, as Switch draws an
// on/off setting.
export type FieldLayout = 'stacked' | 'row';

// How much a field holds against the most it may ('25 / 60').
export type FieldCount = {
	// How many characters it holds now.
	value: number;
	// The most it may hold.
	max: number;
};

export type FieldProps = {
	// The text above the control, such as "Weergavenaam"; defaults to none.
	label?: string;
	// A part of the label set in bold where it first stands in it, such as the words to type in "Typ VERWIJDEREN om te
	// bevestigen"; defaults to none.
	labelEmphasis?: string;
	// A hint under the control, such as "Komt van Discord."; defaults to none. It makes way for the error when there is
	// one.
	description?: string;
	// How many characters the field holds against the most it may, at the end of the label's line and in red when it is
	// over. Defaults to none.
	count?: FieldCount;
	// The message under the control once the field is invalid; defaults to the browser's own message.
	error?: string;
	// The key this field's value is submitted under in a form; defaults to the control's own name.
	name?: string;
	// Forces the error state, for when the check happens outside the field; defaults to false.
	isInvalid?: boolean;
	// How the field is laid out (see FieldLayout). Defaults to stacked.
	layout?: FieldLayout;
	// Extra classes on the root element.
	className?: string;
	// The control: a TextInput, TextArea, Select, NumberField, or a row that holds one. A small control
	// (size="small", used in the dashboard) makes the label and hint denser too.
	children?: ReactNode;
};

type FieldLabelProps = {
	// The label's text.
	label: string;
	// The part of it set in bold, or none.
	labelEmphasis?: string;
};

// The label, with the part that stands out in bold.
const FieldLabel = ({ label, labelEmphasis }: FieldLabelProps) => {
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
}: FieldProps) => {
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
