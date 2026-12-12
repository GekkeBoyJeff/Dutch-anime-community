// What: whether this site may use the camera, as the browser keeps it: 'granted', 'denied', or 'prompt' (the browser
// will ask), followed when it changes; undefined until the browser answered.
// Why: "Kaart scannen" says what the camera is for before the browser asks for the first time, and how to allow it
// when it was refused. The browser keeps that state itself, so the page reads it instead of keeping a flag of its own.
// Use: const permission = useCameraPermission();

import { useEffect, useState } from 'react';

export const useCameraPermission = (): PermissionState | undefined => {
	const [permission, setPermission] = useState<PermissionState>();

	useEffect(() => {
		let status: PermissionStatus | undefined;
		const follow = () => setPermission(status?.state);
		// The name 'camera' is not in TypeScript's list of permission names yet; Chrome, Edge and Safari know it.
		const asked = navigator.permissions
			? navigator.permissions.query({ name: 'camera' as PermissionName })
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
