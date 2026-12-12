'use client';

// CopyLink is a link to share with a button that copies it, such as the page of a new event or a survey. The dashboard
// never posts in Discord itself, so you share the link yourself.

import { useEffect, useState } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';

export type CopyLinkProps = {
	// The full address to copy ("https://dutchanimecommunity.nl/events/dcc-winter").
	url: string;
	// Extra classes on the root element.
	className?: string;
};

// How long the button says "Gekopieerd" before it is ready to copy again, in milliseconds.
const COPIED_SHOWN = 2000;

const CopyLink = ({
	url,
	className,
}: CopyLinkProps) => {
	const [isCopied, setIsCopied] = useState(false);

	useEffect(() => {
		if (!isCopied) {
			return;
		}

		const timer = window.setTimeout(() => setIsCopied(false), COPIED_SHOWN);

		return () => window.clearTimeout(timer);
	}, [isCopied]);

	const handleCopy = async () => {
		await navigator.clipboard.writeText(url);
		setIsCopied(true);
	};

	return (
		<div className={classNames('copy-link', className)}>
			<span className="copy-link-address">
				<Icon name="arrow-up-right" />
				<span className="copy-link-text">{url.replace(/^https?:\/\//, '')}</span>
			</span>
			<Button
				variant="secondary"
				size="small"
				value={isCopied ? 'Gekopieerd' : 'Kopiëren'}
				icon={isCopied ? 'check' : 'copy'}
				onClick={handleCopy}
			/>
		</div>
	);
};

export default CopyLink;
