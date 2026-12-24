import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';

/**
 * "Bedankt!": where every member ends.
 */
const SurveyCanvasEnd = () => (
	<div
		className="survey-canvas-end"
		data-key="end"
	>
		<Media
			variant="plain"
			src="/media/amelia-zwaait.webp"
			alt=""
			size={44}
			ratio="1by1"
		/>
		<Title
			value="Bedankt!"
			size="card"
			element="span"
		/>
		<span className="body is-small survey-canvas-end-text">Resultaten voor de redactie</span>
	</div>
);

export default SurveyCanvasEnd;
