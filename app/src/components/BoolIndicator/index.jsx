import { CheckLg, XLg } from 'react-bootstrap-icons';
import { __ } from '@wordpress/i18n';
import './BoolIndicator.css';

/**
 * A yes-or-no fact, shown as a mark instead of a word.
 *
 * The word it replaces is kept, visually hidden, because colour and shape are
 * the entire on-screen signal and neither reaches a screen reader. The mark
 * answers "is this included", not "is this good": a row whose absence is the
 * ordinary state still reads as a red cross.
 *
 * @param {Object}  props            Component props.
 * @param {boolean} props.value      What the mark stands for.
 * @param {string}  [props.onLabel]  Word the mark stands for when true.
 * @param {string}  [props.offLabel] Word the mark stands for when false.
 * @return {JSX.Element} The rendered indicator.
 */
function BoolIndicator( { value, onLabel, offLabel } ) {
	const on = !! value;
	const label =
		( on ? onLabel : offLabel ) ||
		( on
			? __( 'Yes', 'appideas-email-holinator' )
			: __( 'No', 'appideas-email-holinator' ) );

	return (
		<span
			className={ `aieh-bool-indicator aieh-bool-indicator--${
				on ? 'yes' : 'no'
			}` }
			title={ label }
			data-testid="aieh-bool-indicator"
		>
			{ on ? <CheckLg aria-hidden="true" /> : <XLg aria-hidden="true" /> }
			<span className="visually-hidden">{ label }</span>
		</span>
	);
}

export { BoolIndicator };
export default BoolIndicator;
