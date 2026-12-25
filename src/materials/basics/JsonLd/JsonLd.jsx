/**
 * JsonLd is a page's structured data for search engines: one schema.org object (from src/lib/buildStructuredData.js)
 * written as a `<script type="application/ld+json">`, which a browser never runs.
 */
const JsonLd = ({ data }) => (
	<script
		type="application/ld+json"
		// JSON.stringify leaves "<" as it is, so a value holding "</script>" could end the tag early: every "<" becomes
		// its escape, which JSON reads as the same character (Next.js's guide on JSON-LD).
		dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
	/>
);

export default JsonLd;
