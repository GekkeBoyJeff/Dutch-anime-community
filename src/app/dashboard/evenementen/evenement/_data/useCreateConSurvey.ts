// What: makes the survey after a con with the fixed questions, or finds the draft made before; its answer is the
// survey's id. A toast says when it failed.
// Why: "Een enquête?" on a con's "Na afloop" opens "Enquête versturen" with that survey. The draft shows nowhere until
// it is sent, so nothing loads again.
// Use: const createSurvey = useCreateConSurvey(); createSurvey.mutate(eventId, { onSuccess: (surveyId) => … });

'use client';

import { useMutation } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const createConSurvey = async (eventId: number): Promise<number> => {
	const { data, error } = await getSupabase().rpc('create_con_survey', { target_event: eventId });

	if (error) {
		throw error;
	}

	return data;
};

export const useCreateConSurvey = () => useMutation({
	mutationFn: createConSurvey,
	onError: () => notify({
		type: 'error',
		title: 'De enquête is niet gemaakt. Probeer het opnieuw.',
	}),
});
