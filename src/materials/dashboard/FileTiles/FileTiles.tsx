// FileTiles is files as small tiles side by side that wrap to the next line, each with a file icon, its name and a line
// under it: the files that came with a mail, or that go with the one being written. The whole tile opens the file; a
// spinner takes the place of its icon while it is fetched, and a cross takes out a file that was chosen.
// A consumer that shows tiles on a surface of its own colour sets --file-tiles-background and --file-tiles-outline (a
// box-shadow); not set, a tile is the card colour with a thin line.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Spinner from '@/materials/basics/Spinner/Spinner';

// One file.
export type FileTile = {
	// A key that stays the same for this file.
	key: string;
	// The file's name ("Plattegrond hal 7.pdf").
	name: string;
	// A line under the name ("880 kB · Openen"). Defaults to none.
	sub?: string;
	// Whether the file is on its way after a click on it: a spinner takes the place of its icon and "Wordt opgehaald…"
	// the place of its line, and a second click waits. Defaults to false.
	isPending?: boolean;
	// Opens the file.
	onOpen: () => void;
	// Takes the file out, from a cross at its end, such as a file chosen for a mail. Defaults to none: no cross.
	onRemove?: () => void;
};

export type FileTilesProps = {
	// The files, in the order they show.
	items: FileTile[];
};

const FileTiles = ({ items }: FileTilesProps) => (
	<ul className="file-tiles">
		{items.map((file) => (
			<li
				key={file.key}
				className={classNames('file-tiles-item', file.isPending && 'is-pending')}
			>
				{file.isPending && <Spinner ariaLabel={`${file.name} wordt opgehaald`} />}
				{!file.isPending && <Icon name="file-text" />}
				<span className="file-tiles-name">
					<Interactive
						value={file.name}
						isPending={file.isPending}
						onClick={file.onOpen}
					/>
					{file.isPending && <span className="body is-caption file-tiles-sub">Wordt opgehaald…</span>}
					{!file.isPending && file.sub && <span className="body is-caption file-tiles-sub">{file.sub}</span>}
				</span>
				{file.onRemove && (
					<Interactive
						className="file-tiles-remove"
						icon="close"
						value={`${file.name} weghalen`}
						onClick={file.onRemove}
					/>
				)}
			</li>
		))}
	</ul>
);

export default FileTiles;
