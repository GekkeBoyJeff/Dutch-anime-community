'use client';

// 'use client' makes this component also run in the browser: the saved choice lives in the browser's localStorage.
import { useState, useSyncExternalStore } from 'react';

import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

// The localStorage key the visitor's choice is saved under.
export const CONSENT_STORAGE_KEY = 'cookie-consent';

// Reads and writes the saved choice in localStorage, and tells React when it changes (also from another
// tab), so the bar can hide itself as soon as a choice is made.
const makeConsentStore = () => {
	const listeners = new Set();
	const notify = () => listeners.forEach((listener) => listener());

	const subscribe = (listener) => {
		const handleStorage = (event) => {
			if (event.key === CONSENT_STORAGE_KEY) {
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
	const read = () => {
		try {
			return window.localStorage.getItem(CONSENT_STORAGE_KEY);
		} catch {
			return null;
		}
	};

	// choices: Which category ids the visitor allowed.
	const write = (choices) => {
		try {
			window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(choices));
		} catch {}
		notify();
	};

	return { subscribe, read, write };
};

// The build has no browser and no saved choice, so it renders the bar as for a new visitor; the browser then takes the
// page over (hydrates) without a mismatch, and hides the bar once it has read the choice.
const readOnServer = () => null;

/**
 * CookieConsent is a cookie bar at the bottom of the page: accept all, reject all, or open a panel to pick per
 * category. The choice is saved in the browser, so the bar stays away on later visits.
 */
const CookieConsent = ({ items = [] }) => {
	// useSyncExternalStore reads a value that lives outside React (here localStorage) and renders again whenever the
	// store says it changed. useState with a function makes the store once, on the first render.
	const [store] = useState(makeConsentStore);
	const savedChoice = useSyncExternalStore(store.subscribe, store.read, readOnServer);

	const buildAllChoices = (isOn) =>
		Object.fromEntries(items.map((category) => [category.id, isOn]));

	const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
	const [selection, setSelection] = useState(() =>
		Object.fromEntries(items.map((category) => [category.id, category.isOnByDefault ?? false])),
	);

	const hasCategories = items.length > 0;
	const isPicking = isPreferencesOpen && hasCategories;

	const decide = (choices) => {
		store.write(choices);
		setIsPreferencesOpen(false);
	};

	const handleAcceptAll = () => decide(buildAllChoices(true));
	const handleRejectAll = () => decide(buildAllChoices(false));
	const handleSaveSelection = () => decide(selection);
	const handleOpenPreferences = () => setIsPreferencesOpen(true);

	const toggleCategory = (id, isChecked) => {
		setSelection((current) => ({
			...current,
			[id]: isChecked,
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
			aria-label="We gebruiken cookies"
			className="cookie-consent"
		>
			<div className="cookie-consent-panel" data-colorset="white">
				<div className="cookie-consent-body">
					<Content
						element="p"
						className="cookie-consent-cookie-title"
						value="We gebruiken cookies"
					/>
					<Content
						element="p"
						className="cookie-consent-cookie-text"
						value="We gebruiken cookies om de site te laten werken en om te zien hoe hij wordt gebruikt. Jij kiest wat je toestaat."
					/>
				</div>

				{isPicking && (
					<ul className="cookie-consent-categories">
						<li>
							<Checkbox
								label="Noodzakelijk"
								description="Nodig om de site te laten werken; staat altijd aan."
								checked
								isLocked
							/>
						</li>
						{items.map((category) => (
							<li key={category.id}>
								<Checkbox
									label={category.label}
									description={category.text}
									checked={selection[category.id] ?? false}
									onCheckedChange={(isChecked) => toggleCategory(category.id, isChecked)}
								/>
							</li>
						))}
					</ul>
				)}

				<div className="cookie-consent-actions">
					{isPicking ? (
						<Button
							variant="primary"
							value="Keuzes opslaan"
							onClick={handleSaveSelection}
						/>
					) : (
						<>
							{hasCategories && (
								<Interactive
									className="cookie-consent-link"
									value="Voorkeuren"
									onClick={handleOpenPreferences}
								/>
							)}
							<Button
								variant="secondary"
								value="Alles weigeren"
								onClick={handleRejectAll}
							/>
							<Button
								variant="secondary"
								value="Alles accepteren"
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
