'use client';

// TextInput is a one-line text box for names, email addresses, amounts and searches. Inside a Field it is labelled,
// described and marked invalid automatically. `className` goes on the box around the <input>, every other attribute on
// the <input> itself.
// A consumer can hide the browser's own picker button of a date or time field with --text-input-picker-display: none;
// not set, the browser shows it as it always does.

// 'use client' makes this component also run in the browser: Base UI's input reads the Field around it through React
// context, which Next.js allows only there.
import { Input } from '@base-ui/react/input';
import type { ComponentProps } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// How tall a field is: default 52 (the site and the dashboard), small 46 (a smaller form, such as the sign-in), compact 36
// with small type, square corners and no shadow (a narrow panel full of fields, such as the page editor's).
export type TextInputSize = 'default' | 'small' | 'compact';

// Every attribute a native <input> takes (type, name, placeholder, value, onChange, disabled, readOnly, ref, …)
// plus the props below. The native `size` (a width in characters) and `prefix` attributes are left out because
// this component uses those names for its own props.
export type TextInputProps = Omit<ComponentProps<'input'>, 'size' | 'prefix'> & {
	// How tall the field is (see TextInputSize). Defaults to default.
	size?: TextInputSize;
	// An icon in front of the text, such as `discord` for a name that comes from Discord or `search`. Defaults to none.
	icon?: IconName;
	// A short text in front of the value, such as "€" for an amount. Defaults to none.
	prefix?: string;
};

// With `readOnly` the field shows data the member cannot change here (it comes from Discord). It then looks like a
// bare line, so it never reads as something to fill in.
const TextInput = ({
	size = 'default',
	icon,
	prefix,
	type = 'text',
	className,
	...rest
}: TextInputProps) => {
	return (
		<span className={classNames('text-input', size !== 'default' && `is-${size}`, className)}>
			{icon && (
				<Icon name={icon} />
			)}
			{prefix && (
				<span className="text-input-prefix">{prefix}</span>
			)}
			<Input
				type={type}
				className="text-input-control"
				{...rest}
			/>
		</span>
	);
};

export default TextInput;
