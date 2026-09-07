import { useState, useCallback } from 'react';
import LogModel from '../models/LogModel';

/**
 * Drives the message modal's Resend flow: the confirmation, the real send
 * that follows it, and the transcript of what became of it.
 *
 * Composed by useMailLog rather than the modal itself, the same as
 * useMailMessage — the modal that shows a transcript is a presentational
 * component, and the view that opens it is what owns the id the transcript
 * belongs to.
 *
 * @param {number|string|null} id The message to resend, or null for none.
 * @return {Object} The flow's state, and the calls that change it.
 */
function useResend( id ) {
	const [ show, setShow ] = useState( false );
	const [ sending, setSending ] = useState( false );
	const [ result, setResult ] = useState( null );
	const [ error, setError ] = useState( null );

	const open = useCallback( () => setShow( true ), [] );

	const cancel = useCallback( () => setShow( false ), [] );

	const confirm = useCallback( async () => {
		if ( ! id ) {
			return;
		}

		setShow( false );
		setSending( true );
		setError( null );

		try {
			setResult( await LogModel.resend( id ) );
		} catch ( resendError ) {
			setResult( null );
			setError( resendError.message );
		} finally {
			setSending( false );
		}
	}, [ id ] );

	// Called when the modal itself closes, so a transcript from one message
	// is never left on screen the next time a different message is opened.
	const reset = useCallback( () => {
		setShow( false );
		setSending( false );
		setResult( null );
		setError( null );
	}, [] );

	return { show, sending, result, error, open, cancel, confirm, reset };
}

export { useResend };
export default useResend;
