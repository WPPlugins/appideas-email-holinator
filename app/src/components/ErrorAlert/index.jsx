import { Alert } from 'react-bootstrap';
import './ErrorAlert.css';

/**
 * A danger alert for surfacing request errors.
 *
 * @param {Object}      props           Component props.
 * @param {string|null} [props.message] Error message to display; renders nothing when empty.
 * @return {JSX.Element|null} The rendered alert, or null when there is no message.
 */
function ErrorAlert( { message } ) {
	if ( ! message ) {
		return null;
	}

	return (
		<Alert variant="danger" className="aieh-error-alert">
			{ message }
		</Alert>
	);
}

export { ErrorAlert };
export default ErrorAlert;
