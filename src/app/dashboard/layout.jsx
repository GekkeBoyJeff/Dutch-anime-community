// Next.js takes a viewport only from a server file, so the part of the dashboard's layout that runs in the browser
// stands beside this one, in DashboardLayout.jsx.

// An iPhone zooms in on a focused field with text under about 14.55 px, never past maximum-scale; pinching here is off.
export const viewport = {
	maximumScale: 1,
};

export { default } from './DashboardLayout';
