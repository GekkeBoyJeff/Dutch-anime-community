// What: sends the survey after a con to the group chosen in "Enquête versturen", and loads the events again. A toast
// says whether it worked.
// Why: "Versturen" in the dialog on a con's "Na afloop"; the dialog only asks who, the tab sends. send_survey() checks
// it all again: a draft, at least one question, the closing day not over.
// Use: const sendSurvey = useSendConSurvey(); sendSurvey.mutate({ surveyId, audience }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

type SurveyAudience = Database['public']['Enums']['survey_audience'];

// The survey, and who gets a push about it.
type SurveySending = {
	surveyId: number;
	audience: SurveyAudience;
};

const sendConSurvey = async ({ surveyId, audience }: SurveySending): Promise<void> => {
	const { error } = await getSupabase().rpc('send_survey', {
		target_survey: surveyId,
		audience,
	});

	if (error) {
		throw error;
	}
};

// "Na afloop" and the con's "Enquête" are under the con's key, so everything under 'events' loads again.
export const useSendConSurvey = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: sendConSurvey,
		// The toast shows as soon as the survey is sent; the save stays pending until "Na afloop" has loaded again.
		onSuccess: () => {
			notify({ title: 'Verstuurd. Wie het dashboard als app heeft, krijgt een push.' });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Versturen lukte niet. Probeer het opnieuw.',
		}),
	});
};
