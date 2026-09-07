import { Pagination } from 'react-bootstrap';
import { __, sprintf } from '@wordpress/i18n';
import useMailLog from '../../controllers/useMailLog';
import PageHeader from '../../components/PageHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorAlert from '../../components/ErrorAlert';
import LogToolbar from '../../components/LogToolbar';
import LogTable from '../../components/LogTable';
import MessageModal from '../../components/MessageModal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { APP_MOUNT_ID } from '../../constants';
import './Log.css';

/**
 * The mail log: what this site tried to send, and what became of each message.
 *
 * @return {JSX.Element} The rendered log panel.
 */
function Log() {
	const {
		data,
		loading,
		refreshing,
		error,
		refetch,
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
		open,
		close,
		pendingId,
		confirmDelete,
		cancelDelete,
		remove,
		deleting,
	} = useMailLog();

	// Both dialogs render inside the app's mount point, because that is the only
	// place this bundle's stylesheet reaches.
	const container = document.getElementById( APP_MOUNT_ID );

	return (
		<div className="aieh-log">
			<PageHeader
				title={ __( 'Email log', 'appideas-email-holinator' ) }
			/>
			<ErrorAlert message={ error } />
			{ loading && <LoadingSpinner /> }
			{ /*
			 * Neither the toolbar nor the table below is gated on `! error`
			 * (only the two "nothing here" messages are, since those make a
			 * claim that isn't safe once a request has failed): `error` is
			 * shared by the initial read, a background refresh, a delete, and
			 * a CSV export, and a later one of those failing must not make
			 * rows already on screen disappear behind the alert above — the
			 * same "don't repaint the whole screen away" principle `loading`
			 * vs `refreshing` already applies to a fetch still in flight (see
			 * .claude/skills/background-refresh), extended to one that failed.
			 */ }
			{ ! loading && (
				<LogToolbar
					search={ search }
					onSearchChange={ setSearch }
					onRefresh={ refetch }
					refreshing={ refreshing }
					onDownload={ downloadCsv }
					downloading={ exporting }
					disabled={ 0 === data.total }
					container={ container }
				/>
			) }
			{ ! loading && ! error && 0 === data.total && '' === search && (
				<p className="aieh-log__empty">
					{ __(
						'Nothing has been logged yet. Switch on Log emails and Holinator will record every message this site sends.',
						'appideas-email-holinator'
					) }
				</p>
			) }
			{ ! loading && ! error && 0 === data.total && '' !== search && (
				<p className="aieh-log__empty">
					{ sprintf(
						/* translators: %s: the search text typed into the log's search box. */
						__(
							'No messages match “%s”.',
							'appideas-email-holinator'
						),
						search
					) }
				</p>
			) }
			{ ! loading && 0 < data.total && (
				<>
					<LogTable
						items={ data.items }
						onOpen={ open }
						onDelete={ confirmDelete }
						orderby={ orderby }
						order={ order }
						onSort={ toggleSort }
						refreshing={ refreshing }
					/>
					<LogPager
						page={ page }
						pages={ data.pages }
						onChange={ setPage }
					/>
				</>
			) }
			<MessageModal
				show={ null !== selectedId }
				message={ message.data }
				loading={ message.loading }
				error={ message.error }
				onClose={ close }
				container={ container }
				resend={ resend }
			/>
			<ConfirmDialog
				show={ null !== pendingId }
				title={ __(
					'Delete this message?',
					'appideas-email-holinator'
				) }
				body={ __(
					'The logged copy is removed for good. Nothing is sent, and nothing else on the site changes.',
					'appideas-email-holinator'
				) }
				confirmText={ __( 'Delete', 'appideas-email-holinator' ) }
				busy={ deleting }
				onConfirm={ remove }
				onCancel={ cancelDelete }
				container={ container }
			/>
		</div>
	);
}

/**
 * Steps through the log a page at a time.
 *
 * @param {Object}   props          Component props.
 * @param {number}   props.page     The page on show.
 * @param {number}   props.pages    How many there are.
 * @param {Function} props.onChange Called with the page to move to.
 * @return {JSX.Element|null} The rendered pager, or null when the log fits on one page.
 */
function LogPager( { page, pages, onChange } ) {
	if ( 2 > pages ) {
		return null;
	}

	/*
	 * Pagination.Item rather than Pagination.Prev/Next: those two wrap their
	 * children in an aria-hidden span and name themselves "Previous"/"Next" in
	 * hardcoded English, so a translated plugin would announce two untranslated
	 * words to the one reader who cannot see the labels beside them.
	 */
	return (
		<Pagination className="aieh-log__pager">
			<Pagination.Item
				disabled={ 1 === page }
				onClick={ () => onChange( page - 1 ) }
			>
				{ __( 'Newer', 'appideas-email-holinator' ) }
			</Pagination.Item>
			<Pagination.Item disabled>
				{ sprintf(
					/* translators: 1: current page number. 2: total number of pages. */
					__( 'Page %1$d of %2$d', 'appideas-email-holinator' ),
					page,
					pages
				) }
			</Pagination.Item>
			<Pagination.Item
				disabled={ page === pages }
				onClick={ () => onChange( page + 1 ) }
			>
				{ __( 'Older', 'appideas-email-holinator' ) }
			</Pagination.Item>
		</Pagination>
	);
}

export { Log, LogPager };
export default Log;
