'use client';

// 'use client' makes this component also run in the browser: Base UI's fieldset shares its state with the fields in
// it through React context, which Next.js allows only there.
import { Fieldset } from '@base-ui/react/fieldset';

import { classNames } from '@/lib/classNames';

/**
 * FieldSet is one section of a form: a name and the fields under it, such as "Wanneer en waar" with a name, a date and
 * a number of places. It renders a real `<fieldset>`, so screen readers announce the name with every field in it. Two
 * sections in a row get a hairline between them.
 */
const FieldSet = ({
	legend,
	size = 'default',
	isLegendHidden = false,
	children,
}) => {
	return (
		<Fieldset.Root
			className={classNames(
				'field-set',
				size !== 'default' && `is-${size}`,
				isLegendHidden && 'has-hidden-legend',
			)}
		>
			<Fieldset.Legend className={classNames('field-set-legend', isLegendHidden && 'sr-only')}>{legend}</Fieldset.Legend>
			{children}
		</Fieldset.Root>
	);
};

export default FieldSet;
