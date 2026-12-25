'use client';

// 'use client' makes this component also run in the browser: it keeps the refused files in React state and listens
// for files dropped on it.
import { Input } from '@base-ui/react/input';
import { useId, useState } from 'react';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Spinner from '@/materials/basics/Spinner/Spinner';

// Whether a file matches the `accept` list: an exact type ('image/png'), an extension ('.pdf') or a
// type group ('image/*').
const isAcceptedFile = (file, accept) => {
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

/**
 * FileUpload is a drop area for files that also opens the file picker when clicked: a block with its words in the
 * middle, or one slim line above a list. Underneath is a real `<input type="file">`, so keyboard and screen reader
 * users get the browser's own file input. It refuses files of the wrong type or size and names them; the accepted files
 * go to onFiles.
 */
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
}) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();
	// useId gives an id that is unique on the page, so the drop area's label can point at its own input.
	const inputId = useId();
	const [rejected, setRejected] = useState([]);

	// The browser applies `accept` only to the file picker, not to dropped files, so check both here.
	const isAllowed = (file) => {
		if (maxSize && file.size > maxSize) {
			return false;
		}
		if (!accept) {
			return true;
		}
		return isAcceptedFile(file, accept);
	};

	const chooseFiles = (list) => {
		const candidates = list ? Array.from(list) : [];
		const allowed = candidates.filter(isAllowed);
		const refused = candidates.filter((file) => !allowed.includes(file));

		setRejected(refused.map((file) => file.name));
		onFiles(allowed);
	};

	const handleChange = (event) => {
		chooseFiles(event.target.files);
	};

	const handleDrop = (event) => {
		event.preventDefault();

		const dropped = event.dataTransfer.files;
		if (isPending || dropped.length === 0) {
			return;
		}

		playHaptic();
		chooseFiles(dropped);
	};

	// The browser only allows a drop on an element whose dragover event is cancelled.
	const handleDragOver = (event) => {
		event.preventDefault();
	};

	return (
		<div
			className={classNames(
				'file-upload',
				variant !== 'area' && `is-${variant}`,
				isPending && 'is-disabled',
				rejected.length > 0 && 'is-invalid',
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
