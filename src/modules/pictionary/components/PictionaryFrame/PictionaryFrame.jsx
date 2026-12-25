import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import PictionaryBar from '@/modules/pictionary/components/PictionaryBar/PictionaryBar';
import type { PictionaryBarProps } from '@/modules/pictionary/components/PictionaryBar/PictionaryBar';

export type PictionaryFrameProps = {
	// The bar on top: the way back, the "Publieksscherm" and what else the page offers.
	bar: PictionaryBarProps;
	// The page under the bar: its own main.
	children: ReactNode;
	// Called on every click in the frame, before what was clicked: the game opens the "Publieksscherm" at the first.
	// Defaults to none.
	onClickCapture?: () => void;
	// The page's root class, which its stylesheet styles under. Defaults to none.
	className?: string;
};

/**
 * PictionaryFrame is the frame of a full-screen page of Anime Pictionary: a sheet that scrolls, on the page's colour
 * within a phone's safe area, with the bar on top and the page under it.
 */
const PictionaryFrame = ({
	bar,
	children,
	onClickCapture,
	className,
}: PictionaryFrameProps) => (
	<div
		className={classNames('pictionary-frame', className)}
		onClickCapture={onClickCapture}
	>
		<div className="pictionary-frame-sheet">
			<PictionaryBar {...bar} />
			{children}
		</div>
	</div>
);

export default PictionaryFrame;
