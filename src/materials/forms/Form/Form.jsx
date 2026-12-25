'use client';

// 'use client' makes this component also run in the browser: Base UI's form shares its state with the fields through
// React context, which Next.js allows only there.
import { Form as BaseForm } from '@base-ui/react/form';

import { classNames } from '@/lib/classNames';

/**
 * Form is a `<form>` that checks its Fields before it submits. When a field is invalid it shows the field's error and
 * focuses it; when all are valid it calls onSubmit with the values instead of reloading the page. Base UI's Form is
 * used because the Fields are Base UI Fields: it is what runs their checks.
 */
const Form = ({
	onSubmit,
	className,
	children,
	ref,
}) => {
	return (
		<BaseForm
			ref={ref}
			className={classNames('form', className)}
			onFormSubmit={onSubmit}
		>
			{children}
		</BaseForm>
	);
};

export default Form;
