'use client';

// FileUpload is a drop area for files that also opens the file picker when clicked. Underneath is a real
// <input type="file">, so keyboard and screen reader users get the browser's own file input. It refuses files of the
// wrong type or size and names them; the accepted files go to onFiles.

// 'use client' makes this component also run in the browser: it keeps the refused files in React state and listens
// for files dropped on it.
import { Input } from '@base-ui/react/input';
import { useId, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Spinner from '@/materials/basics/Spinner/Spinner';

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
	isBusy?: boolean;
	// A hint under the label, such as the allowed types and size; defaults to none.
	description?: string;
	// Text for a button-styled part under the hint, e.g. "Kies een bestand"; it opens the same file picker. Defaults
	// to none.
	buttonLabel?: string;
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
	isBusy = false,
	description,
	buttonLabel,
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
		if (isBusy || dropped.length === 0) {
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
		<div className={classNames('file-upload', isBusy && 'is-disabled', rejected.length > 0 && 'is-invalid', className)}>
			<label
				className="file-upload-dropzone"
				htmlFor={inputId}
				onDrop={handleDrop}
				onDragOver={handleDragOver}
			>
				{isBusy && (
					<Spinner
						ariaLabel="Bezig"
						className="file-upload-glyph-spinner"
					/>
				)}
				{!isBusy && (
					<Icon
						name="upload"
						className="file-upload-glyph"
					/>
				)}
				<span className="content file-upload-prompt">{label}</span>
				{description && (
					<span className="content file-upload-hint">{description}</span>
				)}
				{buttonLabel && (
					<span className="file-upload-button">{buttonLabel}</span>
				)}
				{/* Base UI's Input ties the input to a Field around it, so the Field's label points at it too. Base UI
				    would then name the input by that label alone; without aria-labelledby the browser joins both
				    labels, the Field's ("Factuur of bon") and this drop area's own text. */}
				<Input
					id={inputId}
					className="file-upload-input"
					type="file"
					accept={accept}
					multiple={multiple}
					disabled={isBusy}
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
