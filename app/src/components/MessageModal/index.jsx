import { useRef, useCallback } from 'react';
import {
	Modal,
	Button,
	OverlayTrigger,
	Tooltip,
	CloseButton,
	ListGroup,
} from 'react-bootstrap';
import { ArrowCounterclockwise, Printer } from 'react-bootstrap-icons';
import { __, sprintf } from '@wordpress/i18n';
import LoadingSpinner from '../LoadingSpinner';
import ErrorAlert from '../ErrorAlert';
import StatusBadge from '../StatusBadge';
import ConfirmDialog from '../ConfirmDialog';
import { CONTENT_TYPE_HTML } from '../../constants';
import './MessageModal.css';

/** Both header icon buttons render at this fixed size, per the design ask. */
const ACTION_ICON_SIZE = 28;

/**
 * One stored message, read the way a mail client reads one.
 *
 * The addresses stay put and the message scrolls beneath them, because that is
 * the only part anyone scrolls through. `scrollable` on the dialog is what
 * makes that true at the modal level rather than inside the message itself —
 * the header (and, once a resend has run, the transcript footer) stay fixed,
 * the body is the one scrolling region, and the dialog's own height shrinks to
 * fit a short message and caps against the viewport for a long one.
 *
 * @param {Object}           props           Component props.
 * @param {Object|null}      props.message   The stored message, or null while it loads.
 * @param {boolean}          props.loading   Whether the message is still being fetched.
 * @param {string|null}      props.error     A failure to report instead of the message.
 * @param {boolean}          props.show      Whether the dialog is open.
 * @param {Function}         props.onClose   Called when the dialog is dismissed.
 * @param {HTMLElement|null} props.container Where the dialog renders — see the note below.
 * @param {Object}           props.resend    The resend flow, as useResend() returns it.
 * @return {JSX.Element} The rendered dialog.
 */
function MessageModal( {
	message,
	loading,
	error,
	show,
	onClose,
	container,
	resend,
} ) {
	const subject =
		message?.subject || __( '(no subject)', 'appideas-email-holinator' );
	const ready = ! loading && ! error && Boolean( message );
	const transcriptVisible = resend.sending || Boolean( resend.result );

	return (
		<Modal
			show={ show }
			onHide={ onClose }
			size="lg"
			scrollable
			// The build scopes every rule this bundle emits under the app's mount
			// point, and react-bootstrap portals a dialog to document.body — which
			// is outside that scope, where it would render entirely unstyled.
			container={ container }
			aria-labelledby="aieh-message-modal-title"
			className="aieh-message-modal"
		>
			<Modal.Header>
				<Modal.Title
					as="h2"
					id="aieh-message-modal-title"
					className="aieh-message-modal__subject"
				>
					{ loading
						? __( 'Loading message…', 'appideas-email-holinator' )
						: subject }
				</Modal.Title>
				<div className="aieh-message-modal__actions">
					<HeaderIconButton
						icon={ ArrowCounterclockwise }
						label={ __( 'Resend', 'appideas-email-holinator' ) }
						onClick={ resend.open }
						disabled={ ! ready || resend.sending }
						container={ container }
					/>
					<HeaderIconButton
						icon={ Printer }
						label={ __( 'Print', 'appideas-email-holinator' ) }
						onClick={ () => window.print() }
						disabled={ ! ready }
						container={ container }
					/>
					<CloseButton
						onClick={ onClose }
						aria-label={ __( 'Close', 'appideas-email-holinator' ) }
					/>
				</div>
			</Modal.Header>
			<Modal.Body className="aieh-message-modal__body">
				{ loading && <LoadingSpinner /> }
				<ErrorAlert message={ error } />
				{ ready && (
					<>
						<MessageHeader message={ message } />
						<MessageContent message={ message } />
					</>
				) }
			</Modal.Body>
			{ transcriptVisible && (
				<Modal.Footer className="aieh-message-modal__transcript">
					<ResendTranscript
						sending={ resend.sending }
						result={ resend.result }
					/>
				</Modal.Footer>
			) }
			<ConfirmDialog
				show={ resend.show }
				title={ __(
					'Resend this message?',
					'appideas-email-holinator'
				) }
				body={ __(
					'Holinator will send this message again, exactly as stored, under the site’s current settings — including Block outgoing email, if it’s on.',
					'appideas-email-holinator'
				) }
				confirmText={ __( 'Resend', 'appideas-email-holinator' ) }
				variant="primary"
				onConfirm={ resend.confirm }
				onCancel={ resend.cancel }
				container={ container }
			/>
		</Modal>
	);
}

/**
 * A borderless header icon button with a tooltip — the shape
 * `LogToolbar`'s CSV download button already establishes.
 *
 * @param {Object}           props            Component props.
 * @param {Function}         props.icon       The react-bootstrap-icons component to render.
 * @param {string}           props.label      The tooltip text, and the button's accessible name.
 * @param {Function}         props.onClick    Called when the button is pressed.
 * @param {boolean}          [props.disabled] Whether the button is disabled.
 * @param {HTMLElement|null} props.container  Where the tooltip renders — see the note on MessageModal.
 * @return {JSX.Element} The rendered button.
 */
function HeaderIconButton( {
	icon: Icon,
	label,
	onClick,
	disabled,
	container,
} ) {
	return (
		<OverlayTrigger
			placement="top"
			container={ container }
			overlay={ <Tooltip>{ label }</Tooltip> }
		>
			<Button
				type="button"
				variant="link"
				className="aieh-message-modal__action"
				onClick={ onClick }
				disabled={ disabled }
				aria-label={ label }
			>
				<Icon size={ ACTION_ICON_SIZE } aria-hidden="true" />
			</Button>
		</OverlayTrigger>
	);
}

/**
 * The addresses, the date, and what became of the message.
 *
 * @param {Object} props         Component props.
 * @param {Object} props.message The stored message.
 * @return {JSX.Element} The rendered header block.
 */
function MessageHeader( { message } ) {
	return (
		<dl className="aieh-message-modal__meta">
			<MetaRow
				label={ __( 'From', 'appideas-email-holinator' ) }
				value={ message.from_email }
			/>
			<MetaRow
				label={ __( 'To', 'appideas-email-holinator' ) }
				value={ message.recipients.join( ', ' ) }
			/>
			<MetaRow
				label={ __( 'Date', 'appideas-email-holinator' ) }
				value={ message.date_display }
			/>
			<div className="aieh-message-modal__row">
				<dt className="aieh-message-modal__label">
					{ __( 'Status', 'appideas-email-holinator' ) }
				</dt>
				<dd className="aieh-message-modal__value">
					<StatusBadge status={ message.status } />
					{ message.error && (
						<span className="aieh-message-modal__failure">
							{ message.error }
						</span>
					) }
				</dd>
			</div>
			{ 0 < message.attachments.length && (
				<MetaRow
					label={ __( 'Attachments', 'appideas-email-holinator' ) }
					value={ message.attachments.join( ', ' ) }
				/>
			) }
		</dl>
	);
}

/**
 * One labelled line of the message header.
 *
 * @param {Object} props       Component props.
 * @param {string} props.label What the line is called.
 * @param {string} props.value What it says.
 * @return {JSX.Element|null} The rendered row, or null when there is nothing to say.
 */
function MetaRow( { label, value } ) {
	if ( ! value ) {
		return null;
	}

	return (
		<div className="aieh-message-modal__row">
			<dt className="aieh-message-modal__label">{ label }</dt>
			<dd className="aieh-message-modal__value">{ value }</dd>
		</div>
	);
}

/**
 * The message body, rendered as whatever it was going to be sent as.
 *
 * An HTML message goes into a sandboxed frame rather than into this document:
 * everything in the log came from somewhere else — a comment, a form, a
 * customer's name — and the frame keeps scripts, forms, top-level navigation,
 * and popups blocked, so it cannot run a script, submit a form, navigate the
 * page, or open one. It is also what lets the message keep its own styling,
 * which is the point of looking at it.
 *
 * `allow-same-origin` is the one restriction lifted, and only so this
 * document can read the frame's own rendered height and size the frame to
 * fit it — see handleLoad(). That is safe precisely because scripts stay
 * blocked: nothing can run inside the frame to make use of the DOM access
 * same-origin grants.
 *
 * @param {Object} props         Component props.
 * @param {Object} props.message The stored message.
 * @return {JSX.Element} The rendered body.
 */
function MessageContent( { message } ) {
	const frameRef = useRef( null );

	// An iframe has no CSS mechanism to size itself to a nested document's
	// content, so the frame's height is read back and written once the frame
	// has finished loading — a narrow, deliberate exception to writing layout
	// only in the BEM stylesheet.
	const handleLoad = useCallback( () => {
		const root = frameRef.current?.contentDocument?.documentElement;

		if ( root ) {
			frameRef.current.style.height = `${ root.scrollHeight }px`;
		}
	}, [] );

	if ( CONTENT_TYPE_HTML !== message.content_type ) {
		return (
			<pre className="aieh-message-modal__text">{ message.message }</pre>
		);
	}

	return (
		<iframe
			// A fresh frame per message, rather than one frame whose srcDoc is
			// swapped: this guarantees a new load (and so a fresh measurement)
			// on every message rather than briefly showing the previous one's
			// height under the new one's content.
			key={ message.id }
			ref={ frameRef }
			className="aieh-message-modal__frame"
			sandbox="allow-same-origin"
			referrerPolicy="no-referrer"
			srcDoc={ message.message }
			onLoad={ handleLoad }
			title={ sprintf(
				/* translators: %s: the message's subject line. */
				__( 'Message body: %s', 'appideas-email-holinator' ),
				message.subject
			) }
		/>
	);
}

/**
 * The transcript of a resend, and what it came to — the same shapes the
 * Tools tab's test-email transcript renders, because it is the same response
 * shape (AIEH_Log_Controller::resend() mirrors AIEH_Test_Email_Controller).
 *
 * @param {Object}      props         Component props.
 * @param {boolean}     props.sending Whether the resend is still in flight.
 * @param {Object|null} props.result  The response from AIEH_Log_Controller::resend(), once it lands.
 * @return {JSX.Element} The rendered transcript.
 */
function ResendTranscript( { sending, result } ) {
	if ( sending ) {
		return (
			<div className="aieh-message-modal__transcript-body">
				<LoadingSpinner
					label={ __( 'Resending…', 'appideas-email-holinator' ) }
				/>
			</div>
		);
	}

	return (
		<div
			className="aieh-message-modal__transcript-body"
			data-testid="aieh-message-modal-transcript"
		>
			<ListGroup className="aieh-message-modal__steps">
				{ result.steps.map( ( step, index ) => (
					// The steps are a fixed narration replaced wholesale on
					// every resend, never reordered or edited in place.
					<ListGroup.Item key={ index }>{ step }</ListGroup.Item>
				) ) }
			</ListGroup>
			<p className="aieh-message-modal__transcript-result">
				{ __( 'Result:', 'appideas-email-holinator' ) }{ ' ' }
				<StatusBadge status={ result.result } />
			</p>
			{ result.error && (
				<p className="aieh-message-modal__transcript-error">
					{ result.error }
				</p>
			) }
		</div>
	);
}

export { MessageModal };
export default MessageModal;
