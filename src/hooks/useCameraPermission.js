// What: whether this site may use the camera, as the browser keeps it: 'granted', 'denied', or 'prompt' (the browser
// will ask), followed when it changes; undefined until the browser answered.
// Why: "Kaart scannen" says what the camera is for before the browser asks for the first time, and how to allow it
// when it was refused. The browser keeps that state itself, so the page reads it instead of keeping a flag of its own.
// Use: const permission = useCameraPermission();

import { useEffect, useState } from 'react';

export const useCameraPermission = () => {
	const [permission, setPermission] = useState();

	useEffect(() => {
		let status;
		const follow = () => setPermission(status?.state);
		// Chrome, Edge and Safari know the permission name 'camera'; a browser that does not refuses the query (the
		// catch below).
		const asked = navigator.permissions
			? navigator.permissions.query({ name: 'camera' })
			: Promise.reject(new Error('This browser has no permissions API.'));

		asked
			.then((answer) => {
				status = answer;
				follow();
				answer.addEventListener('change', follow);
			})
			// A browser that cannot tell: the page explains the camera as for the first time, and the browser asks.
			.catch(() => setPermission('prompt'));

		return () => status?.removeEventListener('change', follow);
	}, []);

	return permission;
};
