// "Wijzigingen": what the open version changes against the page that is live, each block's name a way to it.

import PageDiff from '@/modules/content/components/PageDiff/PageDiff';
import PageEditorPanel from '@/modules/content/components/PageEditorPanel/PageEditorPanel';
import type { PageChange } from '@/modules/content/lib/pageChanges';

type PageChangesPanelProps = {
	// "Wijzigingen", or "Wat <naam> veranderde" for the web developer who reviews it.
	title: string;
	// The word that came with the version, for the web developer who reviews it. Defaults to none.
	message?: string;
	// What the open version changes against the live page.
	changes: PageChange[];
	// Called with a block's id by a click on its name.
	onGoTo: (blockId: string) => void;
};

const PageChangesPanel = ({
	title,
	message,
	changes,
	onGoTo,
}: PageChangesPanelProps) => {
	return (
		<PageEditorPanel
			tile={{ icon: 'edit' }}
			title={title}
			text="Tegenover de pagina die nu live staat"
			ariaLabel="Wijzigingen"
			className="page-changes"
		>
			{message && (
				<p className="body is-small page-changes-message">{`“${message}”`}</p>
			)}
			<PageDiff
				items={changes}
				onGoTo={onGoTo}
			/>
		</PageEditorPanel>
	);
};

export default PageChangesPanel;
