import Title from '@/materials/basics/Title/Title';

export type PrintHeadProps = {
	// What the page is, under the name: "Jaaroverzicht 2026".
	text: string;
};

/**
 * PrintHead is the top of a printed DAC page: the name "Dutch Anime Community" with what the page is under it, and a
 * line below them, as on the claims to pay and the year overview.
 */
const PrintHead = ({ text }: PrintHeadProps) => (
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
