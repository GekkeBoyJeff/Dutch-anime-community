import { classNames } from '@/lib/classNames';

export type ShortcutProps = {
	// The key, as it is printed on the keyboard: 'esc', '↵', '⌘K'.
	value: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Shortcut is one key on the keyboard, drawn as a small key cap, such as esc beside a search field.
 */
const Shortcut = ({
	value,
	className,
}: ShortcutProps) => {
	return (
		<kbd className={classNames('shortcut', className)}>{value}</kbd>
	);
};

export default Shortcut;
