'use client';

// CookieConsent is a cookie bar at the bottom of the page: accept all, reject all, or open a panel to pick per category.
// The choice is saved in the browser, so the bar stays away on later visits.

// 'use client' makes this component also run in the browser: the saved choice lives in the browser's localStorage.
import { Checkbox } from '@base-ui/react/checkbox';
import { useState, useSyncExternalStore } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

// One kind of cookie the visitor can switch on or off. Essential cookies are always on and need no entry.
export type CookieConsentCategory = {
	// The key saved in the visitor's choice. Keep it the same over time.
	id: string;
	// The name shown in the preferences panel.
	label: string;
	// A short line about what this kind of cookie is for.
	text?: string;
	// Ticked when the panel opens. The visitor can still untick it. Defaults to false.
	isOnByDefault?: boolean;
};

export type CookieConsentProps = {
	// The heading of the bar. Defaults to 'We use cookies'.
	title?: string;
	// The text explaining what the cookies are for. Defaults to an English sentence about keeping the site working.
	text?: string;
	// The kinds of cookie the visitor can switch on or off in the preferences panel. Without any, the
	// bar only offers accept and reject. Defaults to none.
	items?: CookieConsentCategory[];
	// The text of the button that allows every kind. Defaults to 'Accept all'.
	acceptLabel?: string;
	// The text of the button that refuses every kind. Defaults to 'Reject all'.
	rejectLabel?: string;
	// The text of the link that opens the preferences panel. Defaults to 'Preferences'.
	preferencesLabel?: string;
	// The text of the button that saves the ticked kinds. Defaults to 'Save choices'.
	saveLabel?: string;
	// The localStorage key the choice is saved under. Defaults to 'cookie-consent'.
	storageKey?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Which category ids the visitor allowed.
type ConsentChoices = Record<string, boolean>;

// Reads and writes the saved choice in localStorage, and tells React when it changes (also from another
// tab), so the bar can hide itself as soon as a choice is made.
const makeConsentStore = (storageKey: string) => {
	const listeners = new Set<() => void>();
	const notify = () => listeners.forEach((listener) => listener());

	const subscribe = (listener: () => void) => {
		const handleStorage = (event: StorageEvent) => {
			if (event.key === storageKey) {
				notify();
			}
		};

		listeners.add(listener);
		window.addEventListener('storage', handleStorage);

		return () => {
			listeners.delete(listener);
			window.removeEventListener('storage', handleStorage);
		};
	};

	// localStorage throws in some private windows; then the visitor simply has not chosen yet.
	const read = (): string | null => {
		try {
			return window.localStorage.getItem(storageKey);
		} catch {
			return null;
		}
	};

	const write = (choices: ConsentChoices) => {
		try {
			window.localStorage.setItem(storageKey, JSON.stringify(choices));
		} catch {}
		notify();
	};

	return { subscribe, read, write };
};

// The build has no browser and no saved choice, so it renders the bar as for a new visitor; the browser then takes the
// page over (hydrates) without a mismatch, and hides the bar once it has read the choice.
const readOnServer = () => null;

const CookieConsent = ({
	title = 'We use cookies',
	text = 'We use cookies to keep the site working and to understand how it is used. You choose what to allow.',
	items = [],
	acceptLabel = 'Accept all',
	rejectLabel = 'Reject all',
	preferencesLabel = 'Preferences',
	saveLabel = 'Save choices',
	storageKey = 'cookie-consent',
	className,
}: CookieConsentProps) => {
	// useSyncExternalStore reads a value that lives outside React (here localStorage) and renders again whenever the
	// store says it changed. useState with a function makes the store once, on the first render.
	const [store] = useState(() => makeConsentStore(storageKey));
	const savedChoice = useSyncExternalStore(store.subscribe, store.read, readOnServer);

	const buildAllChoices = (isOn: boolean): ConsentChoices =>
		Object.fromEntries(items.map((category) => [category.id, isOn]));

	const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
	const [selection, setSelection] = useState<ConsentChoices>(() =>
		Object.fromEntries(items.map((category) => [category.id, category.isOnByDefault ?? false])),
	);

	const hasCategories = items.length > 0;
	const isPicking = isPreferencesOpen && hasCategories;

	const decide = (choices: ConsentChoices) => {
		store.write(choices);
		setIsPreferencesOpen(false);
	};

	const handleAcceptAll = () => decide(buildAllChoices(true));
	const handleRejectAll = () => decide(buildAllChoices(false));
	const handleSaveSelection = () => decide(selection);
	const handleOpenPreferences = () => setIsPreferencesOpen(true);

	const toggleCategory = (id: string) => {
		setSelection((current) => ({
			...current,
			[id]: !current[id],
		}));
	};

	if (savedChoice) {
		return null;
	}

	return (
		// A dialog for screen readers, but not a modal one: the visitor can still use the page behind it.
		<div
			role="dialog"
			aria-modal="false"
			aria-label={title}
			className={classNames('cookie-consent', isPreferencesOpen && 'has-preferences', className)}
		>
			<div className="cookie-consent-panel" data-colorset="white">
				<div className="cookie-consent-body">
					<Content
						element="p"
						className="cookie-consent-cookie-title"
						value={title}
					/>
					<Content
						element="p"
						className="cookie-consent-cookie-text"
						value={text}
					/>
				</div>

				{isPicking && (
					<ul className="cookie-consent-categories">
						<li className="cookie-consent-category is-locked">
							<span className="cookie-consent-category-control">
								<Checkbox.Root
									className="cookie-consent-control"
									checked
									disabled
									aria-label="Essential cookies (always on)"
								>
									<Checkbox.Indicator className="cookie-consent-indicator">
										<Icon name="check" />
									</Checkbox.Indicator>
								</Checkbox.Root>
								<Content
									element="span"
									className="cookie-consent-category-label"
									value="Essential"
								/>
							</span>
							<Content
								element="span"
								className="cookie-consent-category-description"
								value="Required for the site to work; always on."
							/>
						</li>
						{items.map((category) => (
							<li className="cookie-consent-category" key={category.id}>
								<label className="cookie-consent-category-control">
									<Checkbox.Root
										className="cookie-consent-control"
										checked={selection[category.id] ?? false}
										onCheckedChange={() => toggleCategory(category.id)}
									>
										<Checkbox.Indicator className="cookie-consent-indicator">
											<Icon name="check" />
										</Checkbox.Indicator>
									</Checkbox.Root>
									<Content
										element="span"
										className="cookie-consent-category-label"
										value={category.label}
									/>
								</label>
								{category.text && (
									<Content
										element="span"
										className="cookie-consent-category-description"
										value={category.text}
									/>
								)}
							</li>
						))}
					</ul>
				)}

				{/* Reject and accept look exactly alike: EU privacy law (GDPR) does not allow making one
				    easier than the other. In the preferences panel only the selection is left to confirm. */}
				<div className="cookie-consent-actions">
					{isPicking ? (
						<Button
							variant="primary"
							value={saveLabel}
							onClick={handleSaveSelection}
						/>
					) : (
						<>
							{hasCategories && (
								<Interactive className="cookie-consent-link" onClick={handleOpenPreferences}>
									{preferencesLabel}
								</Interactive>
							)}
							<Button
								variant="secondary"
								value={rejectLabel}
								onClick={handleRejectAll}
							/>
							<Button
								variant="secondary"
								value={acceptLabel}
								onClick={handleAcceptAll}
							/>
						</>
					)}
				</div>
			</div>
		</div>
	);
};

export default CookieConsent;
