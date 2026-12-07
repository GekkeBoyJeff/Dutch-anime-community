// What: reads every row of a Supabase query, page by page, until a page comes back short.
// Why: PostgREST gives at most 1000 rows per request (max_rows in supabase/config.toml), and some screens need them all:
// the answers of a survey for its export, the hints of Anime Pictionary.
// Use: const rows = await loadInPages((from, to) => getSupabase().from('x').select('*').order('id').range(from, to));
// Order the query by a unique column, so a page never skips or repeats a row.

// PostgREST gives at most 1000 rows per request, so the rows are read in pages of that size.
const PAGE_SIZE = 1000;

export const loadInPages = async <Row,>(
	loadPage: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> => {
	const rows: Row[] = [];

	for (let from = 0; ; from += PAGE_SIZE) {
		const { data, error } = await loadPage(from, from + PAGE_SIZE - 1);

		if (error) {
			throw error;
		}

		rows.push(...(data ?? []));

		if (!data || data.length < PAGE_SIZE) {
			return rows;
		}
	}
};
