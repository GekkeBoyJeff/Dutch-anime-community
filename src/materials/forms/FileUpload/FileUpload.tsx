'use client';

// FileUpload is a drop area for files that also opens the file picker when clicked: a block with its words in the
// middle, or one slim line above a list. Underneath is a real <input type="file">, so keyboard and screen reader users
// get the browser's own file input. It refuses files of the wrong type or size and names them; the accepted files go
// to onFiles.

// 'use client' makes this component also run in the browser: it keeps the refused files in React state and listens
// for files dropped on it.
import { Input } from '@base-ui/react/input';
import { useId, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Spinner from '@/materials/basics/Spinner/Spinner';

// How the drop area looks: area, a filled block with the icon, the label and the hint in the middle and the button
// under them (a photo or a receipt to pick); bar, one slim line inside a dashed edge, left-aligned, that reads as one
// sentence: the label in bold, "of" and the button as an underlined link, then the hint (above a list of files).
export type FileUploadVariant = 'area' | 'bar';

export type FileUploadProps = {
	// The text inside the drop area, such as "Sleep een foto hierheen", or the name of the file already chosen.
	label: string;
	// Called with the accepted files whenever the choice changes.
	onFiles: (files: File[]) => void;
	// The file types that are allowed, e.g. 'image/*,.pdf'; defaults to every type.
	accept?: string;
	// Allow picking more than one file; defaults to false.
	multiple?: boolean;
	// Files larger than this many bytes are refused; defaults to no limit.
	maxSize?: number;
	// Something is being uploaded or processed: shows a spinner and blocks new files. Defaults to false.
	isPending?: boolean;
	// A hint on the allowed types and size: under the label in the area, after the label in the bar. Defaults to none.
	description?: string;
	// The words that open the same file picker, e.g. "Kies een bestand": a button-styled part under the hint in the area,
	// an underlined link after the label and "of" in the bar. Defaults to none.
	buttonLabel?: string;
	// How the drop area looks (see FileUploadVariant). Defaults to area.
	variant?: FileUploadVariant;
	// Extra classes on the root element.
	className?: string;
};

// Whether a file matches the `accept` list: an exact type ('image/png'), an extension ('.pdf') or a
// type group ('image/*').
const isAcceptedFile = (file: File, accept: string) => {
	const patterns = accept.split(',').map((pattern) => pattern.trim().toLowerCase());
	const type = file.type.toLowerCase();
	const extension = `.${(file.name.split('.').pop() ?? '').toLowerCase()}`;

	return patterns.some((pattern) => {
		if (pattern === type || pattern === extension) {
			return true;
		}

		const isTypeGroup = pattern.endsWith('/*');
		const groupPrefix = pattern.slice(0, -1);
		return isTypeGroup && type.startsWith(groupPrefix);
	});
};

const FileUpload = ({
	label,
	onFiles,
	accept,
	multiple = false,
	maxSize,
	isPending = false,
	description,
	buttonLabel,
	variant = 'area',
	className,
}: FileUploadProps) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();
	// useId gives an id that is unique on the page, so the drop area's label can point at its own input.
	const inputId = useId();
	const [rejected, setRejected] = useState<string[]>([]);

	// The browser applies `accept` only to the file picker, not to dropped files, so check both here.
	const isAllowed = (file: File) => {
		if (maxSize && file.size > maxSize) {
			return false;
		}
		if (!accept) {
			return true;
		}
		return isAcceptedFile(file, accept);
	};

	const chooseFiles = (list: FileList | null) => {
		const candidates = list ? Array.from(list) : [];
		const allowed = candidates.filter(isAllowed);
		const refused = candidates.filter((file) => !allowed.includes(file));

		setRejected(refused.map((file) => file.name));
		onFiles(allowed);
	};

	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		chooseFiles(event.target.files);
	};

	const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
		event.preventDefault();

		const dropped = event.dataTransfer.files;
		if (isPending || dropped.length === 0) {
			return;
		}

		playHaptic();
		chooseFiles(dropped);
	};

	// The browser only allows a drop on an element whose dragover event is cancelled.
	const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
		event.preventDefault();
	};

	return (
		<div
			className={classNames(
				'file-upload',
				variant !== 'area' && `is-${variant}`,
				isPending && 'is-disabled',
				rejected.length > 0 && 'is-invalid',
				className,
			)}
		>
			<label
				className="file-upload-dropzone"
				htmlFor={inputId}
				onDrop={handleDrop}
				onDragOver={handleDragOver}
			>
				{isPending && (
					<Spinner ariaLabel="Bezig" />
				)}
				{!isPending && (
					<Icon name="upload" />
				)}
				{variant === 'area' && (
					<>
						<span className="file-upload-prompt">{label}</span>
						{description && (
							<span className="file-upload-hint">{description}</span>
						)}
						{buttonLabel && (
							<span className="file-upload-button">{buttonLabel}</span>
						)}
					</>
				)}
				{variant === 'bar' && (
					<span className="file-upload-line">
						<span className="file-upload-prompt">{label}</span>
						{buttonLabel && (
							<>
								{' of '}
								<span className="file-upload-link">{buttonLabel}</span>
							</>
						)}
						{description && ` · ${description}`}
					</span>
				)}
				<Input
					id={inputId}
					className="file-upload-input"
					type="file"
					accept={accept}
					multiple={multiple}
					disabled={isPending}
					onChange={handleChange}
					aria-labelledby={undefined}
				/>
			</label>

			{rejected.length > 0 && (
				<p
					className="file-upload-rejected"
					role="alert"
				>
					Niet toegestaan: {rejected.join(', ')}
				</p>
			)}
		</div>
	);
};

export default FileUpload;
