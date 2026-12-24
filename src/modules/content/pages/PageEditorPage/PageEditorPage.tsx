'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';

import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import { sitePageQuery } from '@/modules/content/data/sitePages';

import PageEditor from './PageEditor';
import PageEditorLoading from './PageEditorLoading';

/**
 * PageEditorPage is the page editor over the whole screen, at /dashboard/inhoud/pagina/?id=…: the blocks of a page on
 * the left, the page in the middle as it will be on the site, and the fields of the chosen block on the right. Every
 * change is saved as a draft, which goes live only after the web developer approves it.
 *
 * Loads the page each time the editor opens. While it loads, the editor shows its own shape in pale blocks; a load that
 * fails shows the error with "Opnieuw proberen", also when loading again after a step fails. The editor draws its own
 * bar, so it stands outside DashboardPage.
 */
const PageEditorPage = () => {
	const searchParams = useSearchParams();
	const pageId = Number(searchParams.get('id'));
	const loaded = useQuery(sitePageQuery(pageId));

	if (loaded.isSuccess && loaded.data) {
		return (
			<PageEditor
				page={loaded.data}
				onReload={() => loaded.refetch()}
			/>
		);
	}

	if (loaded.isPending) {
		return <PageEditorLoading />;
	}

	return (
		<div
			className="page-editor is-empty"
			data-colorset="secondary"
		>
			{loaded.isError && (
				<InlineError
					text="De pagina is niet geladen."
					onRetry={() => loaded.refetch()}
				/>
			)}
			{loaded.isSuccess && (
				<EmptyState
					amelia="peeking"
					text="Deze pagina bestaat niet (meer)."
				/>
			)}
		</div>
	);
};

export default PageEditorPage;
