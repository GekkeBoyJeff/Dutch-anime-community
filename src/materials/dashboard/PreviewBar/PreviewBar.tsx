import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';

export type PreviewBarProps = {
	// What the reader looks at: 'Voorbeeld · nog niet live'.
	text: string;
	// The ways back and on.
	actions: ButtonProps[];
};

/**
 * PreviewBar is the strip above something that is only shown as an example over the screen it came from, such as a post
 * before it is live or a survey filled in by its maker: it says so, and leads back or on.
 */
const PreviewBar = ({
	text,
	actions,
}: PreviewBarProps) => (
	<div
		className="preview-bar"
		data-colorset="white"
	>
		<p className="body is-small preview-bar-text">{text}</p>
		<div className="preview-bar-actions">
			{actions.map((action) => (
				<Button
					key={action.value}
					{...action}
				/>
			))}
		</div>
	</div>
);

export default PreviewBar;
