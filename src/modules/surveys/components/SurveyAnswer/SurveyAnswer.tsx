export type SurveyAnswerProps = {
	// What was written.
	text: string;
	// Who gave it, after the answer that opened it under a follow-up question that several answers open ("Gaf een 2 ·
	// Anoniem").
	caption: string;
};

/**
 * SurveyAnswer is one written answer to an open question of a survey: what was written, as typed, and under it who gave
 * it, with the answer that opened it under a follow-up question ("Gaf een 2 · Anoniem"). A survey's results show the
 * first few under their question, and its pdf every one.
 */
const SurveyAnswer = ({
	text,
	caption,
}: SurveyAnswerProps) => {
	return (
		<figure className="survey-answer">
			<p className="survey-answer-text">{text}</p>
			<figcaption className="survey-answer-caption">{caption}</figcaption>
		</figure>
	);
};

export default SurveyAnswer;
