'use client';

// 'use client' makes this component also run in the browser: Base UI's form shares its state with the fields through
// React context, which Next.js allows only there.
import { Form as BaseForm } from '@base-ui/react/form';
import type { ReactNode, Ref } from 'react';

import { classNames } from '@/lib/classNames';

// The values of a submitted form, keyed by the `name` of each Field.
export type FormValues = Record<string, unknown>;

export type FormProps = {
	// Called with the values once every Field is valid. The page does not reload.
	onSubmit: (values: FormValues) => void;
	// When the Fields check their values: on submit (then again on every change), when a field loses
	// focus, or on every change. Defaults to 'onSubmit'.
	validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
	// Extra classes on the <form>.
	className?: string;
	// The Fields and the submit button.
	children?: ReactNode;
	// Ref to the <form> element. In React 19 a ref is a plain prop, so no forwardRef is needed.
	ref?: Ref<HTMLFormElement>;
};

/**
 * Form is a `<form>` that checks its Fields before it submits. When a field is invalid it shows the field's error and
 * focuses it; when all are valid it calls onSubmit with the values instead of reloading the page. Base UI's Form is
 * used because the Fields are Base UI Fields: it is what runs their checks.
 */
const Form = ({
	onSubmit,
	validationMode = 'onSubmit',
	className,
	children,
	ref,
}: FormProps) => {
	return (
		<BaseForm
			ref={ref}
			className={classNames('form', className)}
			validationMode={validationMode}
			onFormSubmit={onSubmit}
		>
			{children}
		</BaseForm>
	);
};

export default Form;
