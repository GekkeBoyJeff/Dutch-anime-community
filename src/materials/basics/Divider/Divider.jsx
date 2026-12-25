/**
 * Divider is a thin line across the width that separates two parts of a page, such as the sections of a form.
 */
const Divider = () => {
	return (
		// role="separator" tells a screen reader that the line separates two parts, which a plain <div> does not say.
		<div
			role="separator"
			className="divider"
		/>
	);
};

export default Divider;
