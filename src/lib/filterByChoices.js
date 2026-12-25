// What: the choices of a list's Filter (FilterMenu), each with how many rows it matches, and the rows the chosen ones
// leave.
// Why: a list filters the same way wherever its Filter stands: within a section any chosen choice may match, and every
// section with a chosen choice must match ("info@" or "cons@", and unread).
// Use: const { sections, chosen } = filterByChoices(conversations, [buildTopicChoices(), …], value);

// sections: The sections of choices, each under its heading ("Mailbox").
export const filterByChoices = (entries, sections, value) => {
	const chosenPerSection = sections.map((section) => section.items.filter((choice) => value.includes(choice.value)));
	const activeSections = chosenPerSection.filter((choices) => choices.length > 0);
	const chosen = entries.filter((entry) => activeSections.every((choices) => choices.some((choice) => choice.matches(entry))));
	// A choice that matches nothing is left out, unless it is chosen, so it can still be taken off.
	const menuSections = sections.map((section) => {
		const counted = section.items.map((choice) => ({
			value: choice.value,
			label: choice.label,
			description: choice.description,
			chip: choice.chip,
			count: entries.filter(choice.matches).length,
		}));
		const shown = counted.filter((choice) => choice.count > 0 || value.includes(choice.value));

		return {
			heading: section.heading,
			items: shown.map((choice) => ({
				value: choice.value,
				label: choice.label,
				description: choice.description,
				chip: choice.chip,
				detail: String(choice.count),
			})),
		};
	});

	return {
		sections: menuSections,
		chosen,
	};
};
