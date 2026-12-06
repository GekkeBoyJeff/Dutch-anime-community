import Button from '@/materials/basics/Button/Button';
import Progress from '@/materials/basics/Progress/Progress';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import Title from '@/materials/basics/Title/Title';

// What Anime Pictionary shows in the place of the stack while the anime load, the first time on a device: a card of the
// stack's size with how far it is; and when they do not load, what to do about it.

export type CatalogLoadingProps = {
	// How far the anime have loaded, from 0 to 1.
	progress: number;
	// Whether loading failed. Defaults to false.
	isFailed?: boolean;
	// Tries again after a failure.
	onRetry: () => void;
};

const CatalogLoading = ({
	progress,
	isFailed = false,
	onRetry,
}: CatalogLoadingProps) => {
	if (isFailed) {
		return (
			<div className="catalog-loading is-failed">
				<Title
					text="De animes laden niet"
					size={3}
				/>
				<p className="body catalog-loading-text">
					Controleer de wifi van de stand en probeer het opnieuw. Wat al geladen was, blijft bewaard.
				</p>
				<Button
					value="Opnieuw"
					icon="rotate"
					iconPosition="start"
					onClick={onRetry}
				/>
			</div>
		);
	}

	const percent = Math.round(progress * 100);

	return (
		<div className="catalog-loading">
			<div className="catalog-loading-space">
				<div className="catalog-loading-card">
					<Skeleton height="100%" />
				</div>
			</div>
			<div className="catalog-loading-status">
				<p className="body catalog-loading-head">
					<strong>Animes laden</strong>
					<span>{percent}%</span>
				</p>
				<Progress
					value={percent}
					ariaLabel="Animes laden"
				/>
				<p className="body is-small catalog-loading-text">De eerste keer duurt het even; daarna staan ze op dit apparaat.</p>
			</div>
		</div>
	);
};

export default CatalogLoading;
