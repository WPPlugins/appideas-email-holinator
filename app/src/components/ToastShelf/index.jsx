import { Toast, ToastContainer } from 'react-bootstrap';
import {
	TOAST_AUTOHIDE_MS,
	TOAST_VARIANT_DANGER,
	TOAST_VARIANT_SUCCESS,
} from '../../constants';
import './ToastShelf.css';

/** Variants whose background is dark enough to need light body text. */
const DARK_VARIANTS = [ TOAST_VARIANT_SUCCESS, TOAST_VARIANT_DANGER ];

/**
 * Fixed-position stack of dismissible toast notifications.
 *
 * @param {Object}        props           Component props.
 * @param {Array<Object>} props.toasts    Toasts to render: id, title, message, variant, autohide.
 * @param {Function}      props.onDismiss Called with a toast id when it closes.
 * @return {JSX.Element|null} The rendered shelf, or null when there is nothing to show.
 */
function ToastShelf( { toasts, onDismiss } ) {
	if ( ! toasts || 0 === toasts.length ) {
		return null;
	}

	return (
		<ToastContainer
			className="aieh-toast-shelf"
			aria-live="polite"
			aria-atomic="true"
		>
			{ toasts.map( ( toast ) => (
				<Toast
					key={ toast.id }
					bg={ toast.variant }
					onClose={ () => onDismiss( toast.id ) }
					autohide={ toast.autohide }
					delay={ TOAST_AUTOHIDE_MS }
					className="aieh-toast-shelf__toast"
					data-testid={ `aieh-toast-${ toast.id }` }
				>
					<Toast.Header closeButton>
						<strong className="me-auto aieh-toast-shelf__title">
							{ toast.title }
						</strong>
					</Toast.Header>
					<Toast.Body
						className={ `aieh-toast-shelf__body${
							DARK_VARIANTS.includes( toast.variant )
								? ' text-white'
								: ''
						}` }
					>
						{ toast.message }
					</Toast.Body>
				</Toast>
			) ) }
		</ToastContainer>
	);
}

export { ToastShelf, DARK_VARIANTS };
export default ToastShelf;
