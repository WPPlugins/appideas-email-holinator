import { Button, Card, Col, Image, Row, Table } from 'react-bootstrap';
import { __, sprintf } from '@wordpress/i18n';
import PageHeader from '../../components/PageHeader';
/*
 * No ProBadge in the heading. The product name already ends in the word the
 * badge carries, so the pair reads "…Email Holinator PRO [PRO]". The badge's
 * job is marking a tier where tiers are mixed, and nothing on this tab is
 * anything but PRO, so there is nothing here for it to distinguish.
 */
import BoolIndicator from '../../components/BoolIndicator';
// The same generated mark AppShell wears, imported the same way — a default
// import of an SVG is its URL. Delivered as an <img> rather than an inline
// component on purpose: that seals the artwork from page CSS, so it keeps its
// own colours and can never be painted the tier purple.
import productMarkUrl from '../../../../assets/icons/mail-holinator-tile.svg';
import {
	GET_PRO_CTA_LABEL,
	GET_PRO_INTRO,
	GET_PRO_LICENCE_NOTE,
	GET_PRO_REASSURANCE,
	GET_PRO_TABLE_TITLE,
	GET_PRO_URL,
	PRO_COMPARISON_ROWS,
	PRO_FEATURES,
	PRO_PRODUCT_NAME,
	TIER_FREE,
	TIER_LABELS,
	TIER_PRO,
} from '../../constants';
import './GetPro.css';

/**
 * Edge length of the product mark in the opening block, in pixels.
 *
 * Sized to the title-plus-intro column beside it. The match is deliberately
 * approximate and cannot be otherwise — the intro reflows to two lines on a
 * wide panel and four on a cramped one, so any fixed number is right at one
 * width and close at the rest. Not worth measuring at runtime to chase.
 */
const HERO_MARK_SIZE = 128;

/**
 * The control that leaves for the product page.
 *
 * A new tab, because an administrator part-way through reading should come back
 * to the screen they left rather than to a fresh load of it — so the accessible
 * name has to say so.
 *
 * @param {Object} props          Component props.
 * @param {string} [props.size]   react-bootstrap button size.
 * @param {string} [props.testId] Value for the control's data-testid attribute.
 * @return {JSX.Element} The rendered call to action.
 */
function BuyButton( { size = 'lg', testId = 'aieh-get-pro-cta' } ) {
	return (
		<Button
			href={ GET_PRO_URL }
			target="_blank"
			rel="noopener noreferrer"
			variant="primary"
			size={ size }
			aria-label={ sprintf(
				/* translators: %s: the button's own label. */
				__( '%s — opens in a new tab', 'appideas-email-holinator' ),
				GET_PRO_CTA_LABEL
			) }
			className="aieh-get-pro__cta"
			data-testid={ testId }
		>
			{ GET_PRO_CTA_LABEL }
		</Button>
	);
}

/**
 * One cell of the comparison table.
 *
 * A boolean is a mark; anything else is a quantity or a qualification and stays
 * in words.
 *
 * @param {Object}         props       Component props.
 * @param {boolean|string} props.value What this tier offers for the row.
 * @param {string}         props.tier  Which tier's column this is, for the label.
 * @return {JSX.Element} The rendered cell contents.
 */
function OfferCell( { value, tier } ) {
	if ( 'boolean' !== typeof value ) {
		return <span className="aieh-get-pro__offer-text">{ value }</span>;
	}

	return (
		<BoolIndicator
			value={ value }
			onLabel={ sprintf(
				/* translators: %s: tier name, "Free" or "PRO". */
				__( 'Included in %s', 'appideas-email-holinator' ),
				TIER_LABELS[ tier ]
			) }
			offLabel={ sprintf(
				/* translators: %s: tier name, "Free" or "PRO". */
				__( 'Not in %s', 'appideas-email-holinator' ),
				TIER_LABELS[ tier ]
			) }
		/>
	);
}

/**
 * The Get PRO tab: what the paid plugin adds, and how the two tiers compare.
 *
 * Three passes over the same subject, shortest first — a sentence, then six
 * short cards, then the full table — so an administrator who has already
 * decided can leave from the top and one who has not can keep reading and still
 * find a button where they stop. That is why there are two calls to action and
 * not one.
 *
 * FREE-only by design: PRO removes the tab through FILTER_TABS and answers this
 * route with a blank component through SLOT_VIEW_GET_PRO, so the route stays
 * resolvable for a bookmark while the pitch disappears.
 *
 * @return {JSX.Element} The rendered Get PRO view.
 */
function GetPro() {
	return (
		<div className="aieh-get-pro">
			<PageHeader title={ __( 'Get PRO', 'appideas-email-holinator' ) } />

			<Card className="aieh-get-pro__hero">
				<Card.Body className="aieh-get-pro__hero-body">
					{ /*
					 * Mark and naming copy only. The call to action and the
					 * reassurance belong to the whole block rather than to the
					 * text, so they are siblings of this row and range from the
					 * mark's left edge instead of indenting under the paragraph.
					 */ }
					<div className="aieh-get-pro__hero-lede">
						<Image
							className="aieh-get-pro__mark"
							src={ productMarkUrl }
							alt=""
							width={ HERO_MARK_SIZE }
							height={ HERO_MARK_SIZE }
						/>
						{ /*
						 * Left-aligned, not centred. Centred copy next to a
						 * left-hand mark reads as a mistake — the ragged left
						 * edge has nothing to hang off — and left-ranging gives
						 * the intro a straight edge to return to, which is the
						 * whole reason body copy is set that way.
						 */ }
						<div className="aieh-get-pro__hero-text">
							<h2 className="aieh-get-pro__title">
								{ PRO_PRODUCT_NAME }
							</h2>
							<p className="aieh-get-pro__intro">
								{ GET_PRO_INTRO }
							</p>
						</div>
					</div>
					{ /*
					 * Reassurance before the button, not after. The sentence
					 * answers the question that stops an administrator clicking
					 * — whether this replaces what they already have — so it has
					 * to be read before the click, not found underneath it. That
					 * also leaves the button as the last thing in the block,
					 * which is where a call to action belongs.
					 */ }
					<p className="aieh-get-pro__reassurance">
						{ GET_PRO_REASSURANCE }
					</p>
					{ /*
					 * Its own line rather than a fourth clause on the sentence
					 * above, which is already at its limit — and beside the
					 * button rather than in the comparison table, because
					 * unlimited sites is a purchase condition and not a
					 * feature. See GET_PRO_LICENCE_NOTE for both rulings.
					 */ }
					<p className="aieh-get-pro__licence">
						{ GET_PRO_LICENCE_NOTE }
					</p>
					<BuyButton />
				</Card.Body>
			</Card>

			<Row xs={ 1 } lg={ 2 } className="g-3 aieh-get-pro__features">
				{ PRO_FEATURES.map( ( feature ) => (
					<Col key={ feature.id }>
						<Card
							className="aieh-get-pro__feature"
							data-testid={ `aieh-get-pro-feature-${ feature.id }` }
						>
							<Card.Body>
								<h3 className="aieh-get-pro__feature-title">
									{ feature.title }
								</h3>
								<p className="aieh-get-pro__feature-body">
									{ feature.body }
								</p>
							</Card.Body>
						</Card>
					</Col>
				) ) }
			</Row>

			<Card className="aieh-get-pro__table-card">
				<Card.Header>
					<h3 className="aieh-get-pro__table-title">
						{ GET_PRO_TABLE_TITLE }
					</h3>
				</Card.Header>
				<Table
					responsive
					className="aieh-get-pro__table"
					data-testid="aieh-get-pro-table"
				>
					<thead>
						<tr>
							<th scope="col">
								{ __( 'Feature', 'appideas-email-holinator' ) }
							</th>
							{ /*
							 * Plain text, not badges. This is the one place on
							 * the tab where tiers are genuinely mixed, so a
							 * badge would be defensible — but two column
							 * headings in two treatments reads as one of them
							 * being special when neither is.
							 */ }
							<th scope="col">{ TIER_LABELS[ TIER_FREE ] }</th>
							<th scope="col">{ TIER_LABELS[ TIER_PRO ] }</th>
						</tr>
					</thead>
					<tbody>
						{ PRO_COMPARISON_ROWS.map( ( row ) => (
							<tr key={ row.feature }>
								<th scope="row">{ row.feature }</th>
								<td>
									<OfferCell
										value={ row.free }
										tier={ TIER_FREE }
									/>
								</td>
								<td>
									<OfferCell
										value={ row.pro }
										tier={ TIER_PRO }
									/>
								</td>
							</tr>
						) ) }
					</tbody>
				</Table>
			</Card>

			<div className="aieh-get-pro__close">
				<BuyButton size="sm" testId="aieh-get-pro-cta-close" />
			</div>
		</div>
	);
}

export { GetPro };
export default GetPro;
