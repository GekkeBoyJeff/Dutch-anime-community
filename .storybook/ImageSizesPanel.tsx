// The panel "Beeldmaten" under every story: per picture, the part it sits in and its file, the width its `sizes` asks,
// the width it is drawn and the file a visitor's browser takes at 1×, 2× and 3×, with a verdict; "Toon" points at the
// picture in the story. "Meten" measures at the screen width the story has; "Alle breakpoints meten" measures at the
// narrowest and widest width of every range in breakpoints.mjs, one after another.

// The whole module, because Storybook builds this panel's JSX as React.createElement, which needs React in scope.
import * as React from 'react';
import { AddonPanel, Button } from 'storybook/internal/components';
import { STORY_CHANGED } from 'storybook/internal/core-events';
import { addons, types, useChannel, useGlobals } from 'storybook/manager-api';

import { breakpoints } from '../src/design-system/breakpoints.mjs';

import { DENSITIES, IMAGE_SIZES_REQUEST, IMAGE_SIZES_RESULT, IMAGE_SIZES_SHOW } from './imageSizesChannel';
import type { ImageSizesMeasurement, MeasuredPicture } from './imageSizesChannel';

// How long to wait for the story's answer before going on without it.
const ANSWER_TIMEOUT_MS = 5000;

// The narrowest and the widest screen the walk measures: a small phone, and a large screen where every layout has
// stopped growing. The height of the frame while it measures.
const NARROWEST = 360;
const WIDEST = 1920;
const CHECK_HEIGHT = 900;

// One rem in pixels, as browsers set it by default; breakpoints.mjs gives its widths in rem.
const REM = 16;

// One screen width to measure at: the name of its range ('default' is the phone, the others are the breakpoints'
// names), and whether it is the widest of that range, where a picture's `size` must match exactly.
type CheckWidth = {
	range: string;
	width: number;
	isWidest: boolean;
};

// The narrowest and the widest width of every range between the breakpoints, from the phone up.
const getCheckWidths = (): CheckWidth[] => {
	const starts = Object.entries(breakpoints).map(([range, value]) => ({
		range,
		width: Number.parseFloat(value) * REM,
	}));
	const ranges = [
		{
			range: 'default',
			width: NARROWEST,
		},
		...starts.toSorted((first, second) => first.width - second.width),
	];

	return ranges.flatMap((start, index) => {
		const next = ranges[index + 1];

		return [
			{
				range: start.range,
				width: start.width,
				isWidest: false,
			},
			{
				range: start.range,
				width: next ? next.width - 1 : WIDEST,
				isWidest: true,
			},
		];
	});
};

// The rows of one screen width, or of all of them, as one table. `isWidest` says whether the width is the widest of
// its range; unknown when measured at the story's own width.
type ImageSizesRow = MeasuredPicture & {
	width: number;
	range?: string;
	isWidest?: boolean;
};

// The verdict on one picture: the files it loads against the files it needs, per density. A `size` is the widest a
// picture is drawn in its range, so a larger file than needed is only wrong at the widest width of the range.
const getVerdict = (row: ImageSizesRow): string => {
	if (row.isWithoutSize) {
		return 'Geen size: laadt het hele bestand';
	}

	if (!row.files) {
		return 'Geen breedtes (svg of van buiten)';
	}

	const { asked, needed } = row.files;
	const isTooSmall = asked.some((file, index) => file < (needed[index] ?? 0));
	const isExact = asked.every((file, index) => file === needed[index]);

	if (isTooSmall) {
		return 'Te klein';
	}

	if (isExact) {
		return 'Ok';
	}

	return row.isWidest ? 'Te groot' : 'Groter dan hier nodig';
};

// One density's cell: the file the browser takes, and the one the drawn width needs when that differs.
const getFileCell = (row: ImageSizesRow, index: number): string => {
	const asked = row.files?.asked[index];
	const needed = row.files?.needed[index];

	if (asked === undefined || needed === undefined) {
		return '–';
	}

	return asked === needed ? String(asked) : `${asked} (nodig ${needed})`;
};

// The rows of one measurement, with the range it was taken in when the walk took it.
const toRows = (measurement: ImageSizesMeasurement, check?: CheckWidth): ImageSizesRow[] => measurement.pictures.map((picture) => ({
	...picture,
	width: measurement.width,
	range: check?.range,
	isWidest: check?.isWidest,
}));

const CELL_STYLE = {
	padding: '6px 10px',
	textAlign: 'start' as const,
	borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
	whiteSpace: 'nowrap' as const,
};

type ImageSizesTableProps = {
	rows: ImageSizesRow[];
	// Called by "Toon" with the picture's place in the story.
	onShow: (index: number) => void;
};

const ImageSizesTable = ({
	rows,
	onShow,
}: ImageSizesTableProps) => (
	<table style={{ borderCollapse: 'collapse', fontSize: 12 }}>
		<thead>
			<tr>
				{['Scherm', 'Onderdeel', 'Bestand', 'Gevraagd', 'Getekend', ...DENSITIES.map((density) => `${density}×`), 'Oordeel', ''].map((heading) => (
					<th
						key={heading}
						style={CELL_STYLE}
					>
						{heading}
					</th>
				))}
			</tr>
		</thead>
		<tbody>
			{rows.map((row) => (
				<tr key={`${row.width}-${row.index}`}>
					<td style={CELL_STYLE}>{row.range ? `${row.range} ${row.width}` : row.width}</td>
					<td style={CELL_STYLE}>{row.part}</td>
					<td style={CELL_STYLE}>{row.file}</td>
					<td style={CELL_STYLE}>{row.asked ?? '–'}</td>
					<td style={CELL_STYLE}>{row.drawn}</td>
					{DENSITIES.map((density, index) => (
						<td
							key={density}
							style={CELL_STYLE}
						>
							{getFileCell(row, index)}
						</td>
					))}
					<td style={CELL_STYLE}>{getVerdict(row)}</td>
					<td style={CELL_STYLE}>
						<Button
							ariaLabel={`Toon ${row.file}`}
							size="small"
							onClick={() => onShow(row.index)}
						>
							Toon
						</Button>
					</td>
				</tr>
			))}
		</tbody>
	</table>
);

const ImageSizesPanel = () => {
	const [rows, setRows] = React.useState<ImageSizesRow[]>([]);
	const [isMeasuring, setIsMeasuring] = React.useState(false);
	const [globals, updateGlobals] = useGlobals();
	// The one question the panel waits on: called with each answer that arrives. A ref, so the channel's handler always
	// reads the current one.
	const pendingAnswer = React.useRef<((measurement: ImageSizesMeasurement) => void) | undefined>(undefined);

	const emit = useChannel({
		[IMAGE_SIZES_RESULT]: (measurement: ImageSizesMeasurement) => pendingAnswer.current?.(measurement),
		// A table of another story never stays.
		[STORY_CHANGED]: () => setRows([]),
	});

	// Asks the story to measure, at a width or at the one it has, and waits for its answer at that width.
	const requestMeasurement = (width?: number) => new Promise<ImageSizesMeasurement | undefined>((resolve) => {
		const timer = window.setTimeout(() => {
			pendingAnswer.current = undefined;
			resolve(undefined);
		}, ANSWER_TIMEOUT_MS);

		pendingAnswer.current = (measurement) => {
			if (width === undefined || measurement.width === width) {
				window.clearTimeout(timer);
				pendingAnswer.current = undefined;
				resolve(measurement);
			}
		};
		emit(IMAGE_SIZES_REQUEST, width);
	});

	const handleMeasure = async () => {
		setIsMeasuring(true);
		const measurement = await requestMeasurement();
		setRows(measurement ? toRows(measurement) : []);
		setIsMeasuring(false);
	};

	const handleMeasureAll = async () => {
		const previous = globals.viewport;
		const allRows: ImageSizesRow[] = [];
		setIsMeasuring(true);

		for (const check of getCheckWidths()) {
			updateGlobals({
				viewport: {
					value: `${check.width}-${CHECK_HEIGHT}`,
					isRotated: false,
				},
			});
			const measurement = await requestMeasurement(check.width);

			if (measurement) {
				allRows.push(...toRows(measurement, check));
			}
		}

		updateGlobals({ viewport: previous });
		setRows(allRows);
		setIsMeasuring(false);
	};

	const handleShow = (index: number) => emit(IMAGE_SIZES_SHOW, index);

	return (
		<div style={{ padding: 12 }}>
			<div style={{ display: 'flex', gap: 8, marginBlockEnd: 12 }}>
				<Button
					ariaLabel={false}
					onClick={handleMeasure}
					disabled={isMeasuring}
				>
					Meten
				</Button>
				<Button
					ariaLabel={false}
					onClick={handleMeasureAll}
					disabled={isMeasuring}
				>
					{isMeasuring ? 'Bezig met meten…' : 'Alle breakpoints meten'}
				</Button>
			</div>
			{rows.length > 0 ? (
				<ImageSizesTable
					rows={rows}
					onShow={handleShow}
				/>
			) : <p>Geen beelden gemeten. Kies Meten.</p>}
		</div>
	);
};

addons.register('dac/image-sizes', () => {
	addons.add('dac/image-sizes/panel', {
		type: types.PANEL,
		title: 'Beeldmaten',
		render: ({ active }) => (
			<AddonPanel active={Boolean(active)}>
				<ImageSizesPanel />
			</AddonPanel>
		),
	});
});
