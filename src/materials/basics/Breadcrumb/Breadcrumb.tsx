import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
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
	// The icon between two steps, such as chevron-right. Defaults to none: the character ›.
	icon?: IconName;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Breadcrumb is the way up from the page you are on ("Evenementen › Dutch Comic Con winter"), small and quiet
 * above a title. Steps with a url link back; a last step without one is the page you are on, in the text colour.
 */
const Breadcrumb = ({
	items,
	icon,
	className,
}: BreadcrumbProps) => {
	return (
		<nav
			aria-label="Breadcrumb"
			className={classNames('breadcrumb', 'body', 'is-caption', className)}
		>
			<ol className="breadcrumb-list">
				{items.map((item, index) => {
					const isLast = index === items.length - 1;

					return (
						<li
							key={item.value}
							className="breadcrumb-item"
						>
							{item.url && (
								<Interactive
									url={item.url}
									value={item.value}
								/>
							)}
							{!item.url && (
								<span
									className="breadcrumb-step"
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
									{icon && <Icon name={icon} />}
									{!icon && '›'}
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
