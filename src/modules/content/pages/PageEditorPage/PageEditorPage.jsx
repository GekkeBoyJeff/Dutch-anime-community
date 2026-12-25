'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import { sitePageQuery } from '@/modules/content/data/sitePages';

import PageEditor, { EDITOR_COLUMNS } from './PageEditor';

// How many rows of blocks and fields the editor shows while the page loads.
const SKELETON_ROW_COUNT = 5;

/**
 * PageEditorPage is the page editor over the whole screen, at /dashboard/inhoud/pagina/?id=…: the blocks of a page on
 * the left, the page in the middle as it will be on the site, and the fields of the chosen block on the right. Every
 * change is saved as a draft, which goes live only after the web developer approves it.
 *
 * Loads the page each time the editor opens. While it loads, the editor shows its own shape (the bar, the blocks, the
 * page and the fields) in pale blocks, so nothing jumps when they arrive; a load that fails shows the error with
 * "Opnieuw proberen", also when loading again after a step fails. The editor draws its own bar, so it stands outside
 * DashboardPage.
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
		return (
			<div
				className="page-editor is-loading"
				data-colorset="secondary"
				aria-busy="true"
			>
				<VisuallyHidden value="De pagina wordt geladen." />
				<div className="page-editor-loading-bar">
					<Skeleton />
				</div>
				<Columns>
					<Column
						span={EDITOR_COLUMNS.left}
						className="page-editor-left"
					>
						{Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
							<Skeleton key={index} />
						))}
					</Column>
					<Column
						span={EDITOR_COLUMNS.middle}
						className="page-editor-middle"
					>
						<Skeleton />
					</Column>
					<Column
						span={EDITOR_COLUMNS.right}
						className="page-editor-right"
					>
						{Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
							<Skeleton key={index} />
						))}
					</Column>
				</Columns>
			</div>
		);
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
