// EditorBar is the bar on top of an editor that fills the screen (a page of the site, a survey): back to where it came
// from, the name of what is edited and whether it is saved, then the tools and the next steps. Below the width of a
// computer the next steps stand at the bottom of the screen, where a thumb reaches them. It has no surface of its own:
// the editor decides what it stands on.

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// A round button before the next steps, such as undo.
export type EditorBarTool = ButtonProps & {
	// Leaves it out below the width of a computer, where there is no room or the screen has it elsewhere. Defaults to
	// false.
	isDesktopOnly?: boolean;
};

export type EditorBarProps = {
	// Where the arrow back leads.
	backUrl: string;
	// What that is called for a screen reader: 'Terug naar de pagina’s'.
	backLabel: string;
	// The name of what is edited: 'Over DAC'.
	title: string;
	// Where it stands: 'Concept · opgeslagen 14:02'.
	status: string;
	// Stands in place of the status when something asks for attention ("Wacht op jou", "1 regel klopt niet meer").
	// Defaults to none.
	tag?: TagProps;
	// Round buttons before the next steps. Defaults to none.
	tools?: EditorBarTool[];
	// A ⋯ menu below the width of a computer, for what the editor has elsewhere on a wider screen. Defaults to none.
	menuItems?: MenuItem[];
	// The next steps, last the main one.
	actions: ButtonProps[];
	// What stands in the middle, such as the screen a page is looked at on. Defaults to none.
	children?: ReactNode;
};

type EditorBarStatusProps = {
	// Where it stands.
	status: string;
	// Stands in its place. Defaults to none.
	tag?: TagProps;
};

// Where it stands: under the name below the width of a computer, beside the steps from there.
const EditorBarStatus = ({
	status,
	tag,
}: EditorBarStatusProps) => (
	// The key lets a new status fade in.
	<span
		key={tag?.value ?? status}
		className="body is-small editor-bar-status"
	>
		{tag && (
			<Tag
				{...tag}
				isPill
			/>
		)}
		{!tag && status}
	</span>
);

const EditorBar = ({
	backUrl,
	backLabel,
	title,
	status,
	tag,
	tools = [],
	menuItems,
	actions,
	children,
}: EditorBarProps) => (
	<header className="editor-bar">
		<div className="editor-bar-start">
			<Button
				variant="outline"
				icon="arrow-left"
				url={backUrl}
				ariaLabel={backLabel}
			/>
			<div className="editor-bar-name">
				<Title
					text={title}
					size={4}
					element="h1"
				/>
				<EditorBarStatus
					status={status}
					tag={tag}
				/>
			</div>
		</div>

		{children}

		<div className="editor-bar-end">
			<EditorBarStatus
				status={status}
				tag={tag}
			/>
			{tools.map(({ isDesktopOnly = false, ...tool }) => (
				<span
					key={tool.ariaLabel ?? tool.value}
					className={classNames('editor-bar-tool', isDesktopOnly && 'is-hidden')}
				>
					<Button {...tool} />
				</span>
			))}
			{menuItems && (
				<span className="editor-bar-menu">
					<Menu items={menuItems} />
				</span>
			)}
			<div className="editor-bar-actions">
				{actions.map((action) => (
					<Button
						key={action.value}
						{...action}
					/>
				))}
			</div>
		</div>
	</header>
);

export default EditorBar;
