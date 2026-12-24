import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import { HINT_KINDS } from '@/modules/pictionary/lib/hintShape';

export type HintRowProps = {
	// The hint, or null while it is closed: the row then shows only its number, so the audience cannot read it.
	hint: AnimeHint | null;
	// Its place among the anime's hints, from 1.
	number: number;
	// The word beside an open hint that is drawn, which marks the row in yellow: "Je tekent" for the hint drawn,
	// "Erbij" for one drawn as well. Defaults to none: an open hint that is not drawn, as in the preview beside an
	// anime's hints.
	tag?: string;
	// Opens the hint, when the closed row is tapped.
	onOpen: () => void;
};

/**
 * HintRow is one of an anime's hints in Anime Pictionary as a row: its number, then closed "Hint n · Tik om te openen"
 * with an eye, which a tap opens, or open its kind with the kind's icon and its words, in yellow with what it is to the
 * drawer once it is drawn. Closed and open it is as high, so nothing moves when a hint opens.
 */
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
				<IconMark value={number} size={32} />
				<span className="hint-row-text">
					<span className="body is-caption hint-row-kind">{`Hint ${number}`}</span>
					<span className="body hint-row-closed">Tik om te openen</span>
				</span>
				<Icon name="eye" />
			</Interactive>
		);
	}

	return (
		<div className={classNames('hint-row', tag && 'is-drawn')}>
			<IconMark
				value={number}
				size={32}
				tone={tag ? 'dark' : 'default'}
			/>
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
