import { useState, useEffect, useCallback } from 'react';
import LogModel from '../models/LogModel';
import useMailMessage from './useMailMessage';
import useResend from './useResend';
import rowsToCsv from '../utils/csv';
import {
	LOG_PER_PAGE,
	SEARCH_DEBOUNCE_MS,
	ORDERBY_DATE,
	ORDER_ASC,
	ORDER_DESC,
} from '../constants';

/** What the log looks like before the first response lands. */
const EMPTY_PAGE = { items: [], total: 0, pages: 0, page: 1 };

/** The file name every CSV download is saved under. */
const CSV_FILENAME = 'email-log.csv';

/**
 * Saves CSV text to disk as a browser download.
 *
 * @param {string} csv The CSV text.
 * @return {void}
 */
function downloadCsvFile( csv ) {
	const blob = new Blob( [ csv ], { type: 'text/csv;charset=utf-8;' } );
	const url = URL.createObjectURL( blob );
	const link = document.createElement( 'a' );

	link.href = url;
	link.download = CSV_FILENAME;
	link.click();

	URL.revokeObjectURL( url );
}

/**
 * Manages the mail log screen: the page on show, the search and sort it is
 * filtered by, the message open over it, and the deletion waiting to be
 * confirmed.
 *
 * The one controller hook the Log view imports. The message fetch is composed
 * from useMailMessage and the resend flow from useResend rather than repeated
 * here, and every dialog the view renders is a presentational component fed
 * entirely from what this returns. Closing the message modal resets the
 * resend flow along with `selectedId`, so a transcript from one message is
 * never left over the next one opened.
 *
 * @return {Object} The log state, and the calls that change it.
 */
function useMailLog() {
	const [ page, setPage ] = useState( 1 );
	const [ search, setSearch ] = useState( '' );
	const [ debouncedSearch, setDebouncedSearch ] = useState( '' );
	const [ orderby, setOrderby ] = useState( ORDERBY_DATE );
	const [ order, setOrder ] = useState( ORDER_DESC );
	const [ data, setData ] = useState( EMPTY_PAGE );
	const [ loading, setLoading ] = useState( true );
	const [ refreshing, setRefreshing ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ selectedId, setSelectedId ] = useState( null );
	const [ pendingId, setPendingId ] = useState( null );
	const [ deleting, setDeleting ] = useState( false );
	const [ exporting, setExporting ] = useState( false );

	const message = useMailMessage( selectedId );
	const resend = useResend( selectedId );

	// The network fetch a search implies is debounced; the input itself
	// stays fully responsive to every keystroke.
	useEffect( () => {
		const timer = setTimeout(
			() => setDebouncedSearch( search ),
			SEARCH_DEBOUNCE_MS
		);

		return () => clearTimeout( timer );
	}, [ search ] );

	// A new filter or sort changes which rows land on "page 1" — staying on
	// whatever page was on screen would otherwise show the wrong slice, or
	// none at all.
	useEffect( () => {
		setPage( 1 );
	}, [ debouncedSearch, orderby, order ] );

	// Only the very first fetch replaces the whole screen with a spinner.
	// Every fetch after that — a new page, a settled search, a changed sort —
	// finds the previous page still on screen and marks it `refreshing`
	// instead, so the toolbar and table never disappear and repaint.
	const fetchData = useCallback( async () => {
		setRefreshing( true );
		setError( null );

		try {
			setData(
				await LogModel.getAll( {
					page,
					perPage: LOG_PER_PAGE,
					search: debouncedSearch,
					orderby,
					order,
				} )
			);
		} catch ( fetchError ) {
			setError( fetchError.message );
		} finally {
			setLoading( false );
			setRefreshing( false );
		}
	}, [ page, debouncedSearch, orderby, order ] );

	useEffect( () => {
		fetchData();
	}, [ fetchData ] );

	const toggleSort = useCallback(
		( column ) => {
			if ( column === orderby ) {
				setOrder( ( current ) =>
					ORDER_ASC === current ? ORDER_DESC : ORDER_ASC
				);
			} else {
				setOrderby( column );
				setOrder( ORDER_ASC );
			}
		},
		[ orderby ]
	);

	const downloadCsv = useCallback( async () => {
		setExporting( true );
		setError( null );

		try {
			const exported = await LogModel.exportAll( {
				search: debouncedSearch,
				orderby,
				order,
			} );

			downloadCsvFile( rowsToCsv( exported.items ) );
		} catch ( exportError ) {
			setError( exportError.message );
		} finally {
			setExporting( false );
		}
	}, [ debouncedSearch, orderby, order ] );

	const remove = useCallback( async () => {
		if ( ! pendingId ) {
			return;
		}

		setDeleting( true );
		setError( null );

		try {
			await LogModel.remove( pendingId );

			if ( selectedId === pendingId ) {
				setSelectedId( null );
				resend.reset();
			}

			setPendingId( null );

			// Deleting the last row of a later page leaves that page beyond the
			// end of the log, so the screen steps back rather than showing an
			// empty table under a pager that says there is more.
			if ( 1 === data.items.length && 1 < page ) {
				setPage( page - 1 );
			} else {
				await fetchData();
			}
		} catch ( deleteError ) {
			setPendingId( null );
			setError( deleteError.message );
		} finally {
			setDeleting( false );
		}
	}, [ pendingId, selectedId, data.items.length, page, fetchData, resend ] );

	return {
		data,
		loading,
		refreshing,
		error,
		refetch: fetchData,
		page,
		setPage,
		search,
		setSearch,
		orderby,
		order,
		toggleSort,
		downloadCsv,
		exporting,
		message,
		resend,
		selectedId,
		open: setSelectedId,
		close: () => {
			setSelectedId( null );
			resend.reset();
		},
		pendingId,
		confirmDelete: setPendingId,
		cancelDelete: () => setPendingId( null ),
		remove,
		deleting,
	};
}

export { useMailLog, EMPTY_PAGE };
export default useMailLog;
