// What: joins CSS class names into one string and skips the empty ones (false, null, undefined, '').
// Why: almost every component adds a modifier class only when a prop asks for it; this keeps that one readable line
// instead of building the string by hand.
// Use: className={classNames('section', size !== 'm' && `is-${size}`, className)}
export const classNames = (...classes: Array<string | false | null | undefined>): string => {
	return classes.filter(Boolean).join(' ');
};
