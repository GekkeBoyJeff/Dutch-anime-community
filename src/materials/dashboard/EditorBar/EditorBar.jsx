import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';

// Where it stands: under the name below the width of a computer, beside the steps from there.
const EditorBarStatus = ({
	// Where it stands.
	status,
	// Stands in its place.
	tag,
}) => (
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

/**
 * EditorBar is the bar on top of an editor that fills the screen (a page of the site, a survey): back to where it came
 * from, the name of what is edited and whether it is saved, then the tools and the next steps. Below the width of a
 * computer the next steps stand at the bottom of the screen, where a thumb reaches them. It has no surface of its own:
 * the editor decides what it stands on.
 */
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
}) => (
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
