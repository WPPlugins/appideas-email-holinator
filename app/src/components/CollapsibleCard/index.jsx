import { Button, Card, Collapse } from 'react-bootstrap';
import { Gear } from 'react-bootstrap-icons';
import { __, sprintf } from '@wordpress/i18n';
import './CollapsibleCard.css';

/**
 * A card that shows a one-line summary while collapsed and its full content
 * while expanded, with the content unmounted (not just hidden) whenever it
 * is collapsed — so a form nobody can see never lingers as something a save
 * could act on.
 *
 * Published as `window.AIEH.components.CollapsibleCard` so a PRO-injected
 * card, like the Advanced routing card's registered body, reads as the same
 * control this bundle's own collapsible cards use rather than restating the
 * chrome. Presentational only: expand/collapse state is owned by the caller.
 *
 * The disclosure control is a discrete gear button, not the whole header —
 * matching Site Syncinator's `SettingsCard`, the pattern this component is
 * modelled on, rather than a chevron riding a header that is itself a giant
 * click target.
 *
 * @param {Object}   props             Component props.
 * @param {string}   props.title       The card's title, shown in its header.
 * @param {boolean}  props.expanded    Whether the card is currently expanded.
 * @param {Function} props.onToggle    Called with no arguments when the toggle is activated.
 * @param {*}        [props.summary]   Rendered in place of the body while collapsed.
 * @param {*}        [props.children]  Rendered in place of the body while expanded.
 * @param {string}   [props.className] Extra class names for the outer card.
 * @return {JSX.Element} The rendered card.
 */
function CollapsibleCard( {
	title,
	expanded,
	onToggle,
	summary,
	children,
	className = '',
} ) {
	const classes = [ 'aieh-collapsible-card' ];

	if ( expanded ) {
		classes.push( 'aieh-collapsible-card--open' );
	}

	if ( className ) {
		classes.push( className );
	}

	return (
		<Card className={ classes.join( ' ' ) }>
			<Card.Header className="aieh-collapsible-card__header">
				<h2 className="aieh-collapsible-card__title">{ title }</h2>
				<Button
					variant="link"
					size="sm"
					className="aieh-collapsible-card__toggle"
					aria-expanded={ expanded }
					aria-label={
						expanded
							? sprintf(
									/* translators: %s: the card's title. */
									__(
										'Collapse %s',
										'appideas-email-holinator'
									),
									title
							  )
							: sprintf(
									/* translators: %s: the card's title. */
									__(
										'Expand %s',
										'appideas-email-holinator'
									),
									title
							  )
					}
					onClick={ onToggle }
				>
					<Gear
						className="aieh-collapsible-card__gear"
						aria-hidden="true"
					/>
				</Button>
			</Card.Header>

			{ ! expanded && summary && (
				<Card.Body className="aieh-collapsible-card__summary">
					{ summary }
				</Card.Body>
			) }

			<Collapse in={ expanded } unmountOnExit>
				<div>
					<Card.Body className="aieh-collapsible-card__body">
						{ children }
					</Card.Body>
				</div>
			</Collapse>
		</Card>
	);
}

export { CollapsibleCard };
export default CollapsibleCard;
