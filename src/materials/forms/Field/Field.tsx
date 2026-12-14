'use client';

// Field is one form field: a label, the control, and a hint or an error under it. It ties those parts together for
// screen readers (the label points at the control, the hint and error are read with it, and the control is marked
// invalid) and runs the browser's own checks (required, type="email", minLength …).
// A consumer that puts something at the end of the label's line (a counter) keeps room for it with
// --field-label-padding-end; not set, the label runs to the end.

// 'use client' makes this component also run in the browser: Base UI's field keeps whether the control is valid with
// React hooks, which Next.js allows only there.
import { Field as BaseField } from '@base-ui/react/field';
import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

export type FieldProps = {
	// The text above the control, such as "Weergavenaam"; defaults to none.
	label?: string;
	// A part of the label set in bold where it first stands in it, such as the words to type in "Typ VERWIJDEREN om te
	// bevestigen"; defaults to none.
	labelEmphasis?: string;
	// A hint under the control, such as "Komt van Discord."; defaults to none. It makes way for the error when there is
	// one.
	description?: string;
	// The message under the control once the field is invalid; defaults to the browser's own message.
	error?: string;
	// The key this field's value is submitted under in a form; defaults to the control's own name.
	name?: string;
	// Forces the error state, for when the check happens outside the field; defaults to false.
	isInvalid?: boolean;
	// Extra classes on the root element.
	className?: string;
	// The control: a TextInput, TextArea, Select, NumberField, or a row that holds one. A small control
	// (size="small", used in the dashboard) makes the label and hint denser too.
	children?: ReactNode;
};

const Field = ({
	label,
	labelEmphasis,
	description,
	error,
	name,
	isInvalid,
	className,
	children,
}: FieldProps) => {
	// Where the bold part starts in the label; -1 when there is none, or the label does not hold it.
	const emphasisStart = label && labelEmphasis ? label.indexOf(labelEmphasis) : -1;

	return (
		<BaseField.Root
			className={classNames('field', className)}
			name={name}
			invalid={isInvalid}
		>
			{label && (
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
			)}
			{children}
			{description && (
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
