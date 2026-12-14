// HintRow is one of an anime's hints in Anime Pictionary as a row: its number, then closed "Hint n · Tik om te openen"
// with an eye, which a tap opens, or open its kind with the kind's icon and its words, marked with what it is to the
// drawer. Closed and open it is as high, so nothing moves when a hint opens.

import type { AnimeHint } from '@/data/pictionary/animeHints';
import { HINT_KINDS } from '@/lib/pictionary/hintShape';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

export type HintRowProps = {
	// The hint, or null while it is closed: the row then shows only its number, so the audience cannot read it.
	hint: AnimeHint | null;
	// Its place among the anime's hints, from 1.
	number: number;
	// The word beside an open hint: "Je tekent" for the hint drawn, "Erbij" for one drawn as well. Defaults to none.
	tag?: string;
	// Opens the hint, when the closed row is tapped.
	onOpen: () => void;
};

const HintRow = ({
	hint,
	number,
	tag,
	onOpen,
}: HintRowProps) => {
	if (!hint) {
		return (
			<Interactive
				className="hint-row"
				onClick={onOpen}
			>
				<span className="hint-row-number">{number}</span>
				<span className="hint-row-text">
					<span className="body is-caption hint-row-kind">{`Hint ${number}`}</span>
					<span className="body hint-row-closed">Tik om te openen</span>
				</span>
				<Icon name="eye" />
			</Interactive>
		);
	}

	return (
		<div className="hint-row is-open">
			<span className="hint-row-number">{number}</span>
			<span className="hint-row-text">
				<span className="body is-caption hint-row-kind">
					<Icon name={HINT_KINDS[hint.kind].icon} />
					{HINT_KINDS[hint.kind].label}
				</span>
				<Title
					text={hint.text}
					size="card"
					element="span"
				/>
			</span>
			{tag && (
				<Tag
					value={tag}
					isPill
				/>
			)}
		</div>
	);
};

export default HintRow;
