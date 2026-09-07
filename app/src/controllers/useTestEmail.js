import { useState, useCallback } from 'react';
import TestEmailModel from '../models/TestEmailModel';

/**
 * Drives the Tools tab's "Test outgoing email" flow: the dialog that asks for
 * an address, and the real send that follows it.
 *
 * The address resets to `defaultRecipient` every time the dialog opens, so an
 * edit left over from a previous run is never silently reused.
 *
 * @param {string} defaultRecipient Address the dialog opens with — the current user's own.
 * @return {Object} The flow's state, and the calls that change it.
 */
function useTestEmail( defaultRecipient ) {
	const [ show, setShow ] = useState( false );
	const [ to, setTo ] = useState( defaultRecipient );
	const [ sending, setSending ] = useState( false );
	const [ result, setResult ] = useState( null );
	const [ error, setError ] = useState( null );

	const open = useCallback( () => {
		setTo( defaultRecipient );
		setShow( true );
	}, [ defaultRecipient ] );

	const cancel = useCallback( () => setShow( false ), [] );

	const send = useCallback( async () => {
		setShow( false );
		setSending( true );
		setError( null );

		try {
			setResult( await TestEmailModel.send( to ) );
		} catch ( sendError ) {
			setResult( null );
			setError( sendError.message );
		} finally {
			setSending( false );
		}
	}, [ to ] );

	return {
		show,
		to,
		setTo,
		sending,
		result,
		error,
		open,
		cancel,
		send,
		// Whichever way the last attempt went, the button that opens the
		// dialog no longer describes a first try.
		tested: null !== result || null !== error,
	};
}

export { useTestEmail };
export default useTestEmail;
