'use client';

// 'use client' makes this page also run in the browser: it opens the camera and sends the claim from there.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { GENERAL, claimFormQuery } from './_data/loadClaimForm';
import type { ClaimDraft } from './_data/loadClaimForm';
import { useSubmitClaim } from './_data/useSubmitClaim';
import ReceiptCamera from './_parts/ReceiptCamera';

import './new-claim.scss';

// "Jij › Declaraties › Nieuw", at /dashboard/jij/declaraties/nieuw/: claiming back money you paid for DAC. First the
// photo of the receipt, then the amount and the details; the account number is optional, because the treasurer can
// also pay in cash.

// Where the camera for the receipt stands: open over the page, closed (the upload shows, with "Foto maken"), or
// unavailable (it did not start: no camera, no permission, or a browser without camera access; only the upload).
type CameraState = 'open' | 'closed' | 'unavailable';

// A receipt is a photo or a pdf of at most 10 MB, as the receipts bucket allows.
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

// An IBAN without spaces: two letters, two digits, then 11 to 30 letters or digits ("NL91ABNA0417164300"). The
// database checks the same.
const IBAN_PATTERN = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/;

const SIZE = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

// On a phone the camera opens over the page; the upload of a photo or pdf is always there too. "Nieuwe foto en
// opnieuw indienen" on a rejected claim opens this form filled in from it (?opnieuw=…), as a new claim with a new
// photo. The treasurer gets a notification from a trigger in the database.
const NewClaimPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const againParam = searchParams.get('opnieuw');
	const { own } = useDashboard();
	const form = useQuery(claimFormQuery(againParam ? Number(againParam) : undefined, own.id));
	const submit = useSubmitClaim();
	// What the member typed, over the form as it loaded: undefined until they change something.
	const [draft, setDraft] = useState<ClaimDraft>();
	const [file, setFile] = useState<File>();
	// How the camera starts: open at once on a touch screen (a phone or tablet: "a photo first"), closed on a computer,
	// where the receipt is more often a file. The dashboard shows a page only once the member has loaded in the browser,
	// so the touch screen is known when this state starts. Changing the screen later does not move the camera.
	const isTouchScreen = useMediaQuery('(pointer: coarse)');
	const [camera, setCamera] = useState<CameraState>(isTouchScreen ? 'open' : 'closed');

	// The camera did not start: the upload takes over, with one line on why. Kept the same between renders
	// (useCallback), because ReceiptCamera starts the camera in an effect that depends on it.
	const handleCameraUnavailable = useCallback(() => setCamera('unavailable'), []);

	// A photo from the camera or a file from the phone. The upload checks the size itself; a picked file is checked
	// here, because the receipts bucket takes at most 10 MB.
	const handleReceipt = (receipt: File) => {
		if (receipt.size > MAX_RECEIPT_BYTES) {
			notify({
				type: 'error',
				title: 'Dit bestand is groter dan 10 MB. Kies een kleinere foto of pdf.',
			});
			return;
		}

		setFile(receipt);
		setCamera('closed');
	};

	return (
		<div className="new-claim">
			<DashboardPage
				title="Nieuwe declaratie"
				query={form}
				failedText="Het formulier is niet geladen."
			>
				{(loaded) => {
					const claimDraft = draft ?? loaded.draft;
					const treasurer = loaded.treasurerName ?? 'De penningmeester';

					const updateDraft = (change: Partial<ClaimDraft>) => setDraft({
						...claimDraft,
						...change,
					});

					const handleSubmit = () => {
						if (!file) {
							return;
						}

						const amountCents = Math.round((claimDraft.euros ?? 0) * 100);
						const iban = claimDraft.iban.replace(/\s+/g, '').toUpperCase();

						if (amountCents <= 0 || !claimDraft.description.trim() || !claimDraft.receiptDate) {
							notify({
								type: 'error',
								title: 'Vul het bedrag, wat het was en de datum op de bon in.',
							});
							return;
						}

						if (iban && !IBAN_PATTERN.test(iban)) {
							notify({
								type: 'error',
								title: 'Dit rekeningnummer klopt niet. Laat het leeg als je het contant wilt.',
							});
							return;
						}

						submit.mutate({
							memberId: own.id,
							receipt: file,
							eventId: claimDraft.eventId === GENERAL ? null : Number(claimDraft.eventId),
							description: claimDraft.description.trim(),
							amountCents,
							receiptDate: claimDraft.receiptDate,
							iban: iban || null,
							accountHolder: iban && claimDraft.accountHolder.trim() ? claimDraft.accountHolder.trim() : null,
						}, {
							onSuccess: (id) => {
								notify({ title: `Ingediend. ${treasurer} krijgt een melding.` });
								router.push(`/dashboard/jij/declaraties/declaratie/?id=${id}`);
							},
						});
					};

					return (
						<>
							{!file && camera === 'open' && (
								<ReceiptCamera
									onFile={handleReceipt}
									onClose={() => setCamera('closed')}
									onUnavailable={handleCameraUnavailable}
								/>
							)}

							{!file && (
								<Card
									variant="outline"
									className="new-claim-form"
								>
									{camera === 'closed' && (
										<Button
											value="Foto maken"
											icon="camera"
											isWide
											onClick={() => setCamera('open')}
										/>
									)}
									{camera === 'unavailable' && (
										<Hint text="De camera ging niet open. Kies een foto of pdf van je bon." />
									)}
									<FileUpload
										accept="image/*,application/pdf"
										maxSize={MAX_RECEIPT_BYTES}
										label="Foto van je bon"
										description="Een foto of een pdf, hooguit 10 MB."
										buttonLabel="Kies een bestand"
										onFiles={(files) => setFile(files[0])}
									/>
								</Card>
							)}

							{file && (
								<Card
									variant="outline"
									className="new-claim-form"
								>
									<Field label="Bedrag">
										<NumberField
											isMoney
											min={0}
											value={claimDraft.euros}
											onValueChange={(euros) => updateDraft({ euros })}
											size="large"
										/>
									</Field>
									<div className="new-claim-form-file">
										<span className="new-claim-form-file-icon">
											<Icon name="file" />
										</span>
										<span className="new-claim-form-file-text">
											<span className="body">{file.name}</span>
											<span className="body is-caption new-claim-form-file-sub">{`Foto van je bon · ${SIZE.format(file.size / 1024 / 1024)} MB`}</span>
										</span>
										<Button
											variant="outline"
											size="small"
											value="Opnieuw"
											onClick={() => setFile(undefined)}
										/>
									</div>
									<Field label="Waarvoor">
										<Select
											size="small"
											items={[
												{
													value: GENERAL,
													label: 'Algemeen',
												},
												...loaded.events.map((event) => ({
													value: String(event.id),
													label: event.name,
												})),
											]}
											value={claimDraft.eventId}
											onValueChange={(eventId) => updateDraft({ eventId: eventId ?? GENERAL })}
										/>
									</Field>
									<Field label="Wat">
										<TextInput
											size="small"
											maxLength={100}
											placeholder="Treinkaartje Zaandam – Utrecht"
											value={claimDraft.description}
											onChange={(change) => updateDraft({ description: change.target.value })}
										/>
									</Field>
									<Field label="Datum op de bon">
										<TextInput
											type="date"
											size="small"
											icon="calendar"
											value={claimDraft.receiptDate}
											onChange={(change) => updateDraft({ receiptDate: change.target.value })}
										/>
									</Field>
									<div className="new-claim-form-pair">
										<Field label="Rekeningnummer">
											<TextInput
												size="small"
												maxLength={40}
												placeholder="NL00 BANK 0123 4567 89"
												autoComplete="off"
												value={claimDraft.iban}
												onChange={(change) => updateDraft({ iban: change.target.value })}
											/>
										</Field>
										<Field label="Naam op de rekening">
											<TextInput
												size="small"
												maxLength={100}
												placeholder="N. Surname"
												value={claimDraft.accountHolder}
												onChange={(change) => updateDraft({ accountHolder: change.target.value })}
											/>
										</Field>
									</div>
									<Hint text={`Het rekeningnummer is niet verplicht. Zonder spreek je met ${treasurer} af hoe je het krijgt.`} />
									<Hint
										icon="bell"
										text={`${treasurer} krijgt een melding. Meestal is het binnen 3 dagen betaald.`}
									/>
									<Button
										value="Indienen"
										isWide
										disabled={submit.isPending}
										onClick={handleSubmit}
									/>
								</Card>
							)}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads
// ?opnieuw= in the browser.
const NewClaimPageWithSearchParams = () => (
	<Suspense>
		<NewClaimPage />
	</Suspense>
);

export default NewClaimPageWithSearchParams;
