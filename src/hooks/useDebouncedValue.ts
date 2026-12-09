// What: a value that follows another one only once that one has stopped changing for `delay` milliseconds.
// Why: "Leden", "Beheer" and "Evenementen" search the database as you type (the list on "Leden › Iedereen", "Met wie"
// when adding a link, "Wie" when giving an internal role, a host or staff member of an event); waiting until typing
// pauses keeps the database from being asked for every letter.
// Use: const search = useDebouncedValue(query, 250);

'use client';

import { useEffect, useState } from 'react';

export const useDebouncedValue = <Value>(value: Value, delay: number): Value => {
	const [debouncedValue, setDebouncedValue] = useState(value);

	useEffect(() => {
		const timer = setTimeout(() => setDebouncedValue(value), delay);

		return () => clearTimeout(timer);
	}, [value, delay]);

	return debouncedValue;
};
