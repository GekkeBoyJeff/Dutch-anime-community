// PageEditorPanelGroup is one group in a panel of the page editor (PageEditorPanel): a small title, a line under it,
// and its fields one under the other, with a line between two groups.

import type { ReactNode } from 'react';

import Title from '@/materials/basics/Title/Title';

export type PageEditorPanelGroupProps = {
	// The small title over the group ("Kop", "Google en delen"). Defaults to none.
	title?: string;
	// A line under the title, such as where the rest of a block comes from. Defaults to none.
	text?: string;
	// The fields of the group.
	children: ReactNode;
};

const PageEditorPanelGroup = ({
	title,
	text,
	children,
}: PageEditorPanelGroupProps) => {
	return (
		<section className="page-editor-panel-group">
			{title && (
				<Title
					text={title}
					size="caption-caps"
					element="h3"
				/>
			)}
			{text && <p className="body is-small page-editor-panel-group-text">{text}</p>}
			{children}
		</section>
	);
};

export default PageEditorPanelGroup;
