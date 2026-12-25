import Title from '@/materials/basics/Title/Title';

/**
 * PrintHead is the top of a printed DAC page: the name "Dutch Anime Community" with what the page is under it, and a
 * line below them, as on the claims to pay and the year overview.
 */
const PrintHead = ({ text }) => (
	<header className="print-head">
		<Title
			value="Dutch Anime Community"
			size={4}
			element="p"
		/>
		<p className="body is-small">{text}</p>
	</header>
);

export default PrintHead;
