import EmptyState from '@/materials/components/EmptyState/EmptyState';

import BlockFields from './BlockFields/BlockFields';

/**
 * The menu bar or the footer on the right: the fields of the page's own, or, while the page follows Home's, a line that
 * says so with a way to make one of its own.
 */
const PagePartPanel = ({
	// The menu bar or the footer the page shows.
	part,
	// "Menubalk" or "Footer".
	label,
	// Whether the part can be changed (edit access to "Inhoud").
	canEdit,
	// Whether "Weer Home volgen" may let go of the page's own part: never on Home, which every page follows.
	canFollowHome,
	// The field to bring into view after a click on its text in the page.
	focusRequest,
	// Called with the part's new props, and the step it belongs to for "Ongedaan maken"; undefined follows Home again.
	onChange,
}) => {
	if (part.isFollowingHome) {
		return (
			<EmptyState
				icon="home"
				title={`${label} van Home`}
				text={`Deze pagina volgt de ${label.toLowerCase()} van Home. Verander je die op Home, dan verandert hij hier mee.`}
				action={canEdit
					? {
						value: `Eigen ${label.toLowerCase()} voor deze pagina`,
						variant: 'outline',
						// A copy of Home's to change for this page alone.
						onClick: () => onChange(structuredClone(part.block.props)),
					}
					: undefined}
			/>
		);
	}

	return (
		<BlockFields
			block={part.block}
			canEdit={canEdit}
			menuItems={canFollowHome
				? [{
					label: 'Weer Home volgen',
					icon: 'home',
					onClick: () => onChange(undefined),
				}]
				: []}
			focusRequest={focusRequest}
			onChange={(props, fieldPath) => onChange(props, `${part.block.id}:${fieldPath}`)}
		/>
	);
};

export default PagePartPanel;
