import { useState, useEffect, useCallback } from 'react';
import LogModel from '../models/LogModel';

/**
 * Fetches the one logged message a screen is showing.
 *
 * Composed by useMailLog rather than imported by a view: the modal that renders
 * a message is a presentational component, so the view it opens from is what
 * owns the fetch.
 *
 * @param {number|string|null} id The message to read, or null for none.
 * @return {{ data: Object|null, loading: boolean, error: string|null, refetch: Function }} The message state.
 */
function useMailMessage( id ) {
	const [ data, setData ] = useState( null );
	const [ loading, setLoading ] = useState( false );
	const [ error, setError ] = useState( null );

	const fetchData = useCallback( async () => {
		if ( ! id ) {
			setData( null );
			setError( null );
			setLoading( false );
			return;
		}

		setLoading( true );
		setError( null );

		try {
			setData( await LogModel.find( id ) );
		} catch ( fetchError ) {
			setData( null );
			setError( fetchError.message );
		} finally {
			setLoading( false );
		}
	}, [ id ] );

	useEffect( () => {
		fetchData();
	}, [ fetchData ] );

	return { data, loading, error, refetch: fetchData };
}

export { useMailMessage };
export default useMailMessage;
