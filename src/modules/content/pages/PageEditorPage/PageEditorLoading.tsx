import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

import { EDITOR_COLUMNS } from './PageEditor';

// How many rows of blocks and fields the editor shows while the page loads.
const SKELETON_ROW_COUNT = 5;

/**
 * While the page loads, the editor shows its own shape (the bar, the blocks, the page and the fields) in pale blocks,
 * so nothing jumps when they arrive.
 */
const PageEditorLoading = () => {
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
};

export default PageEditorLoading;
