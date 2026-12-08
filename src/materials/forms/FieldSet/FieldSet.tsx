'use client';

// FieldSet is one section of a form: a name and the fields under it, such as "Wanneer en waar" with a name, a date and
// a number of places. It renders a real <fieldset>, so screen readers announce the name with every field in it. Two
// sections in a row get a hairline between them.

// 'use client' makes this component also run in the browser: Base UI's fieldset shares its state with the fields in
// it through React context, which Next.js allows only there.
import { Fieldset } from '@base-ui/react/fieldset';
import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

export type FieldSetProps = {
	// The name of the section, such as "Wanneer en waar"; screen readers read it as the name of the group.
	legend: string;
	// How large the name and the space between the fields are: default, or compact (the name in caption size, small
	// gaps) for a narrow panel. Defaults to default.
	size?: 'default' | 'compact';
	// Shows the name to screen readers only, for a section whose fields already say what it is. Defaults to false.
	isLegendHidden?: boolean;
	// Extra classes on the root element.
	className?: string;
	// The Fields or controls of the section.
	children?: ReactNode;
};

const FieldSet = ({
	legend,
	size = 'default',
	isLegendHidden = false,
	className,
	children,
}: FieldSetProps) => {
	return (
		<Fieldset.Root
			className={classNames(
				'field-set',
				size !== 'default' && `is-${size}`,
				isLegendHidden && 'has-hidden-legend',
				className,
			)}
		>
			<Fieldset.Legend className={classNames('field-set-legend', isLegendHidden && 'sr-only')}>{legend}</Fieldset.Legend>
			{children}
		</Fieldset.Root>
	);
};

export default FieldSet;
