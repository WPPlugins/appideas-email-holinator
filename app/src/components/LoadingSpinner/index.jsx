import { Spinner } from 'react-bootstrap';
import { __ } from '@wordpress/i18n';
import './LoadingSpinner.css';

/**
 * A centered loading indicator wrapping react-bootstrap's Spinner.
 *
 * Half of the controller-hook contract every view renders: `loading` shows
 * this, `error` shows ErrorAlert, and only then does a view render its data.
 *
 * @param {Object} props         Component props.
 * @param {string} [props.label] Accessible label announced to screen readers.
 * @return {JSX.Element} The rendered spinner.
 */
function LoadingSpinner( { label } ) {
	const text = label || __( 'Loading…', 'appideas-email-holinator' );

	return (
		<div className="aieh-loading-spinner">
			<Spinner animation="border" role="status">
				<span className="visually-hidden">{ text }</span>
			</Spinner>
		</div>
	);
}

export { LoadingSpinner };
export default LoadingSpinner;
