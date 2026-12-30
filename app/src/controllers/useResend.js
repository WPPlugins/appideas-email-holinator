import { useState, useCallback, useRef } from 'react';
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

	// Closing the modal or starting a newer resend retires the one in flight.
	const attempt = useRef( 0 );

	const open = useCallback( () => setShow( true ), [] );

	const cancel = useCallback( () => setShow( false ), [] );

	const confirm = useCallback( async () => {
		if ( ! id ) {
			return;
		}

		attempt.current += 1;

		const thisAttempt = attempt.current;
		const settle = ( nextResult, nextError ) => {
			if ( thisAttempt === attempt.current ) {
				setResult( nextResult );
				setError( nextError );
				setSending( false );
			}
		};

		setShow( false );
		setSending( true );
		setError( null );

		try {
			settle( await LogModel.resend( id ), null );
		} catch ( resendError ) {
			settle( null, resendError.message );
		}
	}, [ id ] );

	// Called when the modal itself closes, so a transcript from one message
	// is never left on screen, and a resend still running never lands there.
	const reset = useCallback( () => {
		attempt.current += 1;
		setShow( false );
		setSending( false );
		setResult( null );
		setError( null );
	}, [] );

	return { show, sending, result, error, open, cancel, confirm, reset };
}

export { useResend };
export default useResend;
