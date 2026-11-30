// Breadcrumb is the way up from the page you are on ("Evenementen › Dutch Comic Con winter"), small and quiet
// above a title. Steps with a url link back; a last step without one is the page you are on, in the text colour.

import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';

// One step in the breadcrumb trail.
export type Crumb = {
	// The visible text.
	value: string;
	// Where the step links to. Leave it out on the last step when that is the page you are on.
	url?: string;
};

export type BreadcrumbProps = {
	// The steps, from the top down: "Evenementen", "Dutch Comic Con winter".
	items: Crumb[];
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Breadcrumb = ({
	items,
	className,
}: BreadcrumbProps) => {
	return (
		<nav
			aria-label="Breadcrumb"
			className={classNames('breadcrumb', 'body', 'is-caption', className)}
		>
			<ol>
				{items.map((item, index) => {
					const isLast = index === items.length - 1;

					return (
						<li key={item.value}>
							{item.url && (
								<Interactive
									url={item.url}
									className="breadcrumb-link"
								>
									{item.value}
								</Interactive>
							)}
							{!item.url && (
								// aria-current="page" tells a screen reader that this step is the page you are on.
								<span
									className={classNames('breadcrumb-step', isLast && 'is-current')}
									aria-current={isLast ? 'page' : undefined}
								>
									{item.value}
								</span>
							)}
							{!isLast && (
								// The › is decoration: the list already tells a screen reader that these are steps.
								<span
									className="breadcrumb-separator"
									aria-hidden="true"
								>
									›
								</span>
							)}
						</li>
					);
				})}
			</ol>
		</nav>
	);
};

export default Breadcrumb;
