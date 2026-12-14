import { Suspense } from 'react';

import SurveyFill from '@/materials/site/SurveyFill/SurveyFill';

import '@/materials/site/SurveyQuestionStep/SurveyQuestionStep.scss';
import '@/materials/site/SurveyPageStep/SurveyPageStep.scss';
import '@/materials/site/SurveyForm/SurveyForm.scss';
import '@/materials/site/SurveyFill/SurveyFill.scss';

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
