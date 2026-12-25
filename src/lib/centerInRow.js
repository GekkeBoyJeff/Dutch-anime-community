// What: scrolls the row an element stands in sideways, and only that row, so the element stands in its middle, or as
// near to it as the row's ends allow.
// Why: a row wider than the screen (the faces under a member card, the tabs of a page on a phone) must show its current
// item. scrollIntoView would also scroll every box around the row that can scroll, and once the row is at its end, it
// moves the whole view sideways. The row's stylesheet decides whether it glides (scroll-behavior: smooth), which stops
// under "reduce motion".
// Use: ref={isCurrent ? centerInRow : undefined}: React calls it when that element becomes the current one.

export const centerInRow = (item: HTMLElement | null) => {
	const row = item?.parentElement;

	if (!item || !row) {
		return;
	}

	const itemBox = item.getBoundingClientRect();
	const rowBox = row.getBoundingClientRect();
	// How far the middle of the item is from the middle of the row.
	const distance = itemBox.left + itemBox.width / 2 - (rowBox.left + rowBox.width / 2);

	row.scrollBy({
		left: distance,
	});
};
