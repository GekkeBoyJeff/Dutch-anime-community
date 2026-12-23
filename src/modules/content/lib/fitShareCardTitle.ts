// What: splits the title of a share card into one to four lines and picks the size of its type, so the title is as
// large as fits.
// Why: the share card shows each line of the title in a block of its own, and a short title ("Home") should fill the
// card as well as a long one; only the build knows how wide a line is in Geist Bold, so it measures and this decides.
// Use: const { lines, size } = await fitShareCardTitle(title, Boolean(label), measureWidth);
//      measureWidth('Samen naar') answers the width of that text at a type size of 1 pixel.

// The room the title has on the card, in pixels: the width of its widest block, and the height of all its blocks
// together, less with the label above them.
const TITLE_WIDTH = 560;
const TITLE_HEIGHT = 340;
const TITLE_HEIGHT_WITH_LABEL = 330;
// The largest the title's type gets, in pixels.
const LARGEST_SIZE = 150;
const MOST_LINES = 4;

// A block's size as a part of the type size: its height, the room on both sides of the text, and the gap to the next
// block. ShareCard draws the blocks with the same numbers.
export const SHARE_CARD_BLOCK = {
	height: 1.15,
	padding: 0.17,
	gap: 0.15,
};

// Of the splits whose longest line is less than this much longer than the shortest possible, the most even one wins,
// so "Zo was de DAC-stand / op Abunai 2026:" beats a first line of only "Zo was de".
const EVEN_ENOUGH = 1.02;

type ShareCardSplit = {
	lines: string[];
	widths: number[];
};

// Every way to cut the words into `count` lines, in order.
const getSplits = (words: string[], count: number): string[][] => {
	if (count === 1) {
		return [[words.join(' ')]];
	}

	const splits: string[][] = [];

	for (let cut = 1; cut <= words.length - count + 1; cut += 1) {
		for (const rest of getSplits(words.slice(cut), count - 1)) {
			splits.push([words.slice(0, cut).join(' '), ...rest]);
		}
	}

	return splits;
};

// How uneven the lines are: the sum of how much shorter each line is than the longest, squared.
const getUnevenness = ({ widths }: ShareCardSplit) => {
	const widest = Math.max(...widths);
	let unevenness = 0;

	for (const width of widths) {
		unevenness += (widest - width) ** 2;
	}

	return unevenness;
};

// The split into `count` lines whose longest line is shortest, the most even of those that come close.
const findBestSplit = async (words: string[], count: number, measureWidth: (text: string) => Promise<number>) => {
	const splits: ShareCardSplit[] = [];

	for (const lines of getSplits(words, count)) {
		const widths = await Promise.all(lines.map(measureWidth));
		splits.push({
			lines,
			widths,
		});
	}

	const shortestWidest = Math.min(...splits.map((split) => Math.max(...split.widths)));
	const closeSplits = splits.filter((split) => Math.max(...split.widths) <= shortestWidest * EVEN_ENOUGH);
	const evenestSplits = closeSplits.toSorted((first, second) => getUnevenness(first) - getUnevenness(second));

	return evenestSplits[0];
};

export const fitShareCardTitle = async (title: string, hasLabel: boolean, measureWidth: (text: string) => Promise<number>) => {
	const words = title.split(/\s+/).filter(Boolean);
	const height = hasLabel ? TITLE_HEIGHT_WITH_LABEL : TITLE_HEIGHT;
	let best = {
		lines: [title],
		size: 0,
	};

	for (let count = 1; count <= Math.min(MOST_LINES, words.length); count += 1) {
		const split = await findBestSplit(words, count, measureWidth);

		// A title of at least `count` words always has a split into `count` lines; TypeScript cannot see that.
		if (!split) {
			continue;
		}

		const widest = Math.max(...split.widths);
		const sizeForWidth = TITLE_WIDTH / (widest + 2 * SHARE_CARD_BLOCK.padding);
		const sizeForHeight = height / (count * SHARE_CARD_BLOCK.height + (count - 1) * SHARE_CARD_BLOCK.gap);
		const size = Math.floor(Math.min(LARGEST_SIZE, sizeForWidth, sizeForHeight));

		if (size > best.size) {
			best = {
				lines: split.lines,
				size,
			};
		}
	}

	return best;
};
