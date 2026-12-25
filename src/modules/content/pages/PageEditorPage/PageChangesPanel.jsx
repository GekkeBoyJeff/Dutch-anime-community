import PageDiff from './PageDiff/PageDiff';
import PageEditorPanel from './PageEditorPanel/PageEditorPanel';

/**
 * "Wijzigingen": what the open version changes against the page that is live, each block's name a way to it.
 */
const PageChangesPanel = ({
	// "Wijzigingen", or "Wat <naam> veranderde" for the web developer who reviews it.
	title,
	// The word that came with the version, for the web developer who reviews it.
	message,
	// What the open version changes against the live page.
	changes,
	// Called with a block's id by a click on its name.
	onGoTo,
}) => {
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
