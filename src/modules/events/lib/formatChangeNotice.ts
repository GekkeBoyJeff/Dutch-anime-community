// What: the line that says who hears it when a published event gets another date, time or place: "Verander je de datum,
// de tijd of de plek, dan krijgen de 5 aanmeldingen een melding."
// Why: the database tells everyone who signed up (trigger notify_changed_event), also when a con is changed in its steps,
// so the plan form and the steps both say it first.
// Use: <Alert tone="info" text={formatChangeNotice(signupCount)} />, only when someone signed up

export const formatChangeNotice = (signupCount: number): string => (
	`Verander je de datum, de tijd of de plek, dan ${signupCount === 1 ? 'krijgt de aanmelding' : `krijgen de ${signupCount} aanmeldingen`} een melding.`
);
