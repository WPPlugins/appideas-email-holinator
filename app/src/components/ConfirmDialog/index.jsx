import { Modal, Button } from 'react-bootstrap';
import { __ } from '@wordpress/i18n';
import './ConfirmDialog.css';

/**
 * Asks before an action proceeds.
 *
 * Deliberately a dialog rather than the browser's own confirm(): that one
 * blocks the whole tab, cannot say which message it means, and looks like
 * nothing else on the screen.
 *
 * @param {Object}           props             Component props.
 * @param {boolean}          props.show        Whether the dialog is open.
 * @param {string}           props.title       The question, as a heading.
 * @param {string}           props.body        What is about to happen.
 * @param {string}           props.confirmText Label for the confirm button.
 * @param {string}           [props.variant]   Bootstrap variant for the confirm button — 'danger' for a destructive action, something milder otherwise.
 * @param {boolean}          [props.busy]      Whether the action is already under way.
 * @param {Function}         props.onConfirm   Called when the action is confirmed.
 * @param {Function}         props.onCancel    Called when the dialog is dismissed.
 * @param {HTMLElement|null} props.container   Where the dialog renders, inside the app's CSS scope.
 * @return {JSX.Element} The rendered dialog.
 */
function ConfirmDialog( {
	show,
	title,
	body,
	confirmText,
	variant = 'danger',
	busy,
	onConfirm,
	onCancel,
	container,
} ) {
	return (
		<Modal
			show={ show }
			onHide={ onCancel }
			container={ container }
			centered
			aria-labelledby="aieh-confirm-dialog-title"
			className="aieh-confirm-dialog"
		>
			<Modal.Header closeButton>
				<Modal.Title as="h2" id="aieh-confirm-dialog-title">
					{ title }
				</Modal.Title>
			</Modal.Header>
			<Modal.Body className="aieh-confirm-dialog__body">
				{ body }
			</Modal.Body>
			<Modal.Footer>
				<Button
					variant="secondary"
					onClick={ onCancel }
					disabled={ busy }
				>
					{ __( 'Cancel', 'appideas-email-holinator' ) }
				</Button>
				<Button
					variant={ variant }
					onClick={ onConfirm }
					disabled={ busy }
				>
					{ confirmText }
				</Button>
			</Modal.Footer>
		</Modal>
	);
}

export { ConfirmDialog };
export default ConfirmDialog;
