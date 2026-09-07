import { useState, useEffect, useCallback } from 'react';
import SettingsModel from '../models/SettingsModel';
import { SETTINGS_CHANGED_EVENT } from '../constants';

/** What the switches look like before the first response lands. */
const EMPTY_STATUS = { block_email: false, log_email: false, state: '' };

/**
 * Reads the two switches as they currently stand, for the Tools tab's Status card.
 *
 * A read-only view of the same settings the toolbar's switches write — this
 * hook fetches on mount and never saves, so the two switches stay the one
 * place a setting is changed. The toolbar renders on this screen too, so this
 * also listens for SETTINGS_CHANGED_EVENT and adopts its payload directly,
 * keeping the Status card live with a switch flipped a few pixels away.
 *
 * @return {Object} The status state.
 */
function useMailStatus() {
	const [ data, setData ] = useState( EMPTY_STATUS );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( null );

	const fetchData = useCallback( async () => {
		setLoading( true );
		setError( null );

		try {
			setData( await SettingsModel.get() );
		} catch ( fetchError ) {
			setError( fetchError.message );
		} finally {
			setLoading( false );
		}
	}, [] );

	useEffect( () => {
		fetchData();
	}, [ fetchData ] );

	useEffect( () => {
		const onSettingsChanged = ( event ) => setData( event.detail );

		window.addEventListener( SETTINGS_CHANGED_EVENT, onSettingsChanged );

		return () =>
			window.removeEventListener(
				SETTINGS_CHANGED_EVENT,
				onSettingsChanged
			);
	}, [] );

	return { data, loading, error, refetch: fetchData };
}

export { useMailStatus, EMPTY_STATUS };
export default useMailStatus;
