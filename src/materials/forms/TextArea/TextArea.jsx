'use client';

// 'use client' makes this component also run in the browser: Base UI's field control reads the Field around it
// through React context, which Next.js allows only there.
import { Field } from '@base-ui/react/field';
import type { ComponentProps } from 'react';

import { classNames } from '@/lib/classNames';
import type { TextInputSize } from '@/materials/forms/TextInput/TextInput';

// Every attribute a native <textarea> takes (name, placeholder, value, disabled, readOnly, ref, …) except `onChange`,
// plus the props below: the text comes through onValueChange. `rows` defaults to 4.
export type TextAreaProps = Omit<ComponentProps<'textarea'>, 'onChange'> & {
	// default (52 high), small (46 high, the dashboard's forms) or compact (36 high, a narrow panel full of fields), the
	// same as TextInput. Defaults to default.
	size?: TextInputSize;
	// Called on every change with the new text ('' when cleared).
	onValueChange?: (value: string) => void;
};

/**
 * TextArea is a text box for several lines, such as a message or a description. It looks like a TextInput, and inside
 * a Field it is labelled and described automatically. It can only be resized vertically, so it never breaks the layout
 * sideways.
 */
const TextArea = ({
	size = 'default',
	rows = 4,
	className,
	onValueChange,
	...rest
}: TextAreaProps) => {
	// Base UI has no textarea of its own, so Field.Control renders one through `render`: that keeps the
	// label, hint and error wiring of the Field while the element is a real <textarea>.
	return (
		<Field.Control
			className={classNames('text-area', size !== 'default' && `is-${size}`, className)}
			onValueChange={onValueChange}
			render={(
				<textarea
					rows={rows}
					{...rest}
				/>
			)}
		/>
	);
};

export default TextArea;
