// What: the ref for a list whose rows glide: a new row fades in, a removed row fades out, and the rows around it, or a
// row moved with "Eerder" or "Later", slide to their new place. It goes on the element whose direct children are the
// rows, and on one level of a list only: in a list of groups (months, days), the level whose rows come and go. Every
// list it is on keeps measuring its rows (where each one is, again every two seconds, and after an animation around it
// ends), so each level more measures the page again.
// Why: CSS cannot animate a row that React takes away or moves, so the small library auto-animate does it, set up once
// here so every list of the dashboard moves at the same speed and easing. It leaves the rows a list first appears with
// as they are, and moves nothing for someone whose system asks for less motion.
// Use: <ul ref={animateListRows}>…</ul>

import autoAnimate from '@formkit/auto-animate';

// `$speed-fast` (0.2 s) and `$ease` of src/design-system/_tokens.scss, the speed and easing of the dashboard's other
// movement; a TypeScript file cannot read Sass, so they are written here as well. auto-animate takes this time for a
// row that moves or leaves (one and a half times it for a row that fades in), and this easing for a row that moves.
const LIST_MOTION = {
	duration: 200,
	easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
};

// React calls the returned function when the list leaves the page (a ref's cleanup, since React 19).
export const animateListRows = (list: HTMLElement | null) => {
	if (!list) {
		return;
	}

	const controller = autoAnimate(list, LIST_MOTION);

	return () => controller.destroy?.();
};
