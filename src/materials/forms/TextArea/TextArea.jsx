'use client';

// 'use client' makes this component also run in the browser: Base UI's field control reads the Field around it
// through React context, which Next.js allows only there.
import { Field } from '@base-ui/react/field';

import { classNames } from '@/lib/classNames';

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
}) => {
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
