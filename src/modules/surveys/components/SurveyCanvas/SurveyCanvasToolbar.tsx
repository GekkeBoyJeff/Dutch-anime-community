import { useControls, useTransformComponent } from 'react-zoom-pan-pinch';
import type { ReactZoomPanPinchContextState } from 'react-zoom-pan-pinch';

import Button from '@/materials/basics/Button/Button';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Menu from '@/materials/components/Menu/Menu';

// The scale of the plane, for the percentage in the bar. Outside the component, so the package's hook keeps one
// function to compare.
const getScale = ({ state }: ReactZoomPanPinchContextState): number => state.scale;

type SurveyCanvasToolbarProps = {
	// "Toevoegen aan pagina 3".
	heading: string;
	// The six kinds, which add a question to the chosen page.
	kindItems: MenuItem[];
	// "Pagina" and "Vervolgvraag".
	moreItems: MenuItem[];
	// Whether "Toevoegen" and the arrows back and forth show.
	canEdit: boolean;
	// Whether there is a change to take back.
	canUndo: boolean;
	// Whether there is a change to do again.
	canRedo: boolean;
	// How long zooming glides, in milliseconds: 0 under "reduce motion". Defaults to the package's own.
	animationTime?: number;
	onUndo: () => void;
	onRedo: () => void;
};

/**
 * The bar at the bottom: "Toevoegen", zooming out and in with the zoom in between, fitting every card in view, and the
 * arrows back and forth. The package's controls work only inside its wrapper, so this is a part of its own. Undo and
 * redo stay without a fill while there is nothing to take back or do again, as on the design (SurveyCanvas.scss).
 */
const SurveyCanvasToolbar = ({
	heading,
	kindItems,
	moreItems,
	canEdit,
	canUndo,
	canRedo,
	animationTime,
	onUndo,
	onRedo,
}: SurveyCanvasToolbarProps) => {
	const { zoomIn, zoomOut, fitToView } = useControls();
	const scale = useTransformComponent(getScale);

	return (
		<div className="survey-canvas-toolbar">
			{canEdit && (
				<Menu
					heading={heading}
					items={kindItems}
					actions={moreItems}
				>
					<Button
						icon="plus"
						value="Toevoegen"
					/>
				</Menu>
			)}
			<span className="survey-canvas-toolbar-group">
				<Button
					variant="text"
					icon="minus"
					ariaLabel="Uitzoomen"
					onClick={() => zoomOut(undefined, animationTime)}
				/>
				<span className="body is-small survey-canvas-toolbar-zoom">{`${Math.round(scale * 100)}%`}</span>
				<Button
					variant="text"
					icon="plus"
					ariaLabel="Inzoomen"
					onClick={() => zoomIn(undefined, animationTime)}
				/>
				<Button
					variant="text"
					icon="expand"
					ariaLabel="Passend"
					onClick={() => fitToView({
						maxScale: 1,
						animationTime,
					})}
				/>
			</span>
			{canEdit && (
				<span className="survey-canvas-toolbar-group">
					<Button
						variant="text"
						icon="undo"
						ariaLabel="Ongedaan maken"
						disabled={!canUndo}
						onClick={onUndo}
					/>
					<Button
						variant="text"
						icon="redo"
						ariaLabel="Opnieuw"
						disabled={!canRedo}
						onClick={onRedo}
					/>
				</span>
			)}
		</div>
	);
};

export default SurveyCanvasToolbar;
