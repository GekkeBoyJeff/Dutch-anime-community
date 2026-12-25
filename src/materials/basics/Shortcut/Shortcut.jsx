export type ShortcutProps = {
	// The key, as it is printed on the keyboard: 'esc', '↵', '⌘K'.
	value: string;
};

/**
 * Shortcut is one key on the keyboard, drawn as a small key cap, such as esc beside a search field.
 */
const Shortcut = ({ value }: ShortcutProps) => {
	return (
		<kbd className="shortcut">{value}</kbd>
	);
};

export default Shortcut;
