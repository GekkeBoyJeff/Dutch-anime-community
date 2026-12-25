/**
 * Shortcut is one key on the keyboard, drawn as a small key cap, such as esc beside a search field.
 */
const Shortcut = ({ value }) => {
	return (
		<kbd className="shortcut">{value}</kbd>
	);
};

export default Shortcut;
