import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';

type SurveyCanvasBeginProps = {
	// "Anoniem, Discord-naam of ingelogd".
	fillModes: string;
	// "30 november".
	closingDay: string;
	// Whether a click opens the settings.
	canEdit: boolean;
	onOpenSettings: () => void;
};

type SurveyCanvasBeginContentProps = {
	fillModes: string;
	closingDay: string;
};

// What "Begin" shows: how the survey is filled in and when it closes.
const SurveyCanvasBeginContent = ({
	fillModes,
	closingDay,
}: SurveyCanvasBeginContentProps) => (
	<>
		<IconMark
			icon="users"
			size={32}
			shape="square"
		/>
		<Title
			value="Begin"
			size="card"
			element="span"
		/>
		<span className="body is-small survey-canvas-begin-text">{fillModes}</span>
		<span className="body is-small survey-canvas-begin-text">{`Sluit ${closingDay}`}</span>
	</>
);

/**
 * "Begin": with edit access a button that opens the settings, otherwise only shown.
 */
const SurveyCanvasBegin = ({
	fillModes,
	closingDay,
	canEdit,
	onOpenSettings,
}: SurveyCanvasBeginProps) => (
	<>
		{canEdit && (
			<Interactive
				className="survey-canvas-begin"
				data-key="begin"
				onClick={onOpenSettings}
			>
				<SurveyCanvasBeginContent
					fillModes={fillModes}
					closingDay={closingDay}
				/>
			</Interactive>
		)}
		{!canEdit && (
			<div
				className="survey-canvas-begin"
				data-key="begin"
			>
				<SurveyCanvasBeginContent
					fillModes={fillModes}
					closingDay={closingDay}
				/>
			</div>
		)}
	</>
);

export default SurveyCanvasBegin;
