import { Modal, Form, Button } from 'react-bootstrap';
import { __ } from '@wordpress/i18n';
import './TestEmailModal.css';

/**
 * Asks for an address before sending a real message through Holinator.
 *
 * @param {Object}           props            Component props.
 * @param {boolean}          props.show       Whether the dialog is open.
 * @param {string}           props.to         The address the form currently holds.
 * @param {Function}         props.onChangeTo Called with the new value as the field is edited.
 * @param {Function}         props.onSend     Called when the send is confirmed.
 * @param {Function}         props.onCancel   Called when the dialog is dismissed.
 * @param {HTMLElement|null} props.container  Where the dialog renders — see MessageModal for why.
 * @return {JSX.Element} The rendered dialog.
 */
function TestEmailModal( {
	show,
	to,
	onChangeTo,
	onSend,
	onCancel,
	container,
} ) {
	return (
		<Modal
			show={ show }
			onHide={ onCancel }
			container={ container }
			centered
			aria-labelledby="aieh-test-email-modal-title"
			className="aieh-test-email-modal"
		>
			<Modal.Header closeButton>
				<Modal.Title as="h2" id="aieh-test-email-modal-title">
					{ __( 'Send a test email', 'appideas-email-holinator' ) }
				</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				<Form.Group controlId="aieh-test-email-to">
					<Form.Label>
						{ __( 'To', 'appideas-email-holinator' ) }
					</Form.Label>
					<Form.Control
						type="email"
						value={ to }
						onChange={ ( event ) =>
							onChangeTo( event.target.value )
						}
					/>
				</Form.Group>
			</Modal.Body>
			<Modal.Footer>
				<Button variant="secondary" onClick={ onCancel }>
					{ __( 'Cancel', 'appideas-email-holinator' ) }
				</Button>
				<Button
					variant="primary"
					onClick={ onSend }
					disabled={ '' === to.trim() }
				>
					{ __( 'Send now', 'appideas-email-holinator' ) }
				</Button>
			</Modal.Footer>
		</Modal>
	);
}

export { TestEmailModal };
export default TestEmailModal;
