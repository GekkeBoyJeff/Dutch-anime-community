/**
 * Container is the content of a section, centred. The section gives the space on both sides; Container keeps the
 * content as wide as it is on a 1440 screen when the screen is wider, so a line of cards never stretches further.
 */
const Container = ({ children }) => {
	return (
		<div className="container">
			{children}
		</div>
	);
};

export default Container;
