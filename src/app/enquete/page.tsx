import { Suspense } from 'react';

import SurveyFill from '@/modules/surveys/components/SurveyFill/SurveyFill';

import '@/modules/surveys/components/SurveyForm/SurveyPageStep/SurveyQuestionStep/SurveyQuestionStep.scss';
import '@/modules/surveys/components/SurveyForm/SurveyPageStep/SurveyPageStep.scss';
import '@/modules/surveys/components/SurveyForm/SurveyForm.scss';
import '@/modules/surveys/components/SurveyFill/SurveyFill.scss';

// /enquete/?id=12: filling in a survey, for anyone with the link (see SurveyFill). It lives outside /dashboard/ on purpose:
// the dashboard sends whoever is not signed in to /login/, and a survey can be filled in without an account. The page
// reads ?id= in the browser (the site is a static export, with no page per survey), so it waits inside Suspense.
const SurveyFillPage = () => {
	return (
		<Suspense>
			<SurveyFill />
		</Suspense>
	);
};

export default SurveyFillPage;
