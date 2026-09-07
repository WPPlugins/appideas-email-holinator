import { Badge } from 'react-bootstrap';
import { TIER_PRO } from '../../constants';
import './ProBadge.css';

/**
 * The filled badge that marks which tier a surface belongs to.
 *
 * Purple is the PRO marker and means one thing wherever it appears, so the
 * Free tone is deliberately neutral rather than a second brand colour — and
 * so the badge is used only where tiers are genuinely mixed. On a surface
 * where everything is PRO there is nothing for it to distinguish.
 *
 * @param {Object} props        Component props.
 * @param {string} props.label  Word the badge carries, e.g. "PRO".
 * @param {string} [props.tone] Tier the badge is painted for — `pro` or `free`.
 * @return {JSX.Element} The rendered badge.
 */
function ProBadge( { label, tone = TIER_PRO } ) {
	return (
		<Badge
			bg={ null }
			className={ `aieh-pro-badge aieh-pro-badge--${ tone }` }
			data-testid="aieh-pro-badge"
		>
			{ label }
		</Badge>
	);
}

export { ProBadge };
export default ProBadge;
