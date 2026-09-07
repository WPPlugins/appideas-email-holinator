import { Table, Button, Spinner } from 'react-bootstrap';
import {
	Trash3,
	Paperclip,
	CaretUpFill,
	CaretDownFill,
} from 'react-bootstrap-icons';
import { __, _n, sprintf } from '@wordpress/i18n';
import StatusBadge from '../StatusBadge';
import {
	ORDERBY_DATE,
	ORDERBY_TO,
	ORDERBY_SUBJECT,
	ORDERBY_STATUS,
	ORDER_ASC,
	ORDER_DESC,
} from '../../constants';
import './LogTable.css';

/** The sortable columns, in table order. */
const COLUMNS = [
	{ key: ORDERBY_DATE, label: __( 'Date', 'appideas-email-holinator' ) },
	{ key: ORDERBY_TO, label: __( 'To', 'appideas-email-holinator' ) },
	{
		key: ORDERBY_SUBJECT,
		label: __( 'Subject', 'appideas-email-holinator' ),
	},
	{ key: ORDERBY_STATUS, label: __( 'Status', 'appideas-email-holinator' ) },
];

/**
 * The log, one message a row.
 *
 * Presentational: it is handed rows and its callbacks, and knows nothing about
 * where the rows came from, how deleting one works, or how sorting is stored.
 *
 * @param {Object}   props              Component props.
 * @param {Object[]} props.items        The messages on this page.
 * @param {Function} props.onOpen       Called with a message id when a row is chosen.
 * @param {Function} props.onDelete     Called with a message id when its bin is pressed.
 * @param {string}   [props.orderby]    Which column the log is sorted by.
 * @param {string}   [props.order]      'asc' or 'desc'.
 * @param {Function} [props.onSort]     Called with a column key when its header is chosen.
 * @param {boolean}  [props.refreshing] Whether a new page is loading behind this one — disables the table and overlays a spinner rather than replacing it.
 * @return {JSX.Element} The rendered table.
 */
function LogTable( {
	items,
	onOpen,
	onDelete,
	orderby = ORDERBY_DATE,
	order = ORDER_DESC,
	onSort = () => {},
	refreshing = false,
} ) {
	return (
		<div className="aieh-log-table__wrap">
			<Table
				hover
				responsive
				aria-busy={ refreshing }
				className={ `aieh-log-table${
					refreshing ? ' aieh-log-table--refreshing' : ''
				}` }
			>
				<thead>
					<tr>
						{ COLUMNS.map( ( column ) => (
							<SortableHeader
								key={ column.key }
								column={ column.key }
								label={ column.label }
								active={ orderby === column.key }
								order={ order }
								onSort={ onSort }
							/>
						) ) }
						<th
							scope="col"
							className="aieh-log-table__actions-heading"
						>
							<span className="visually-hidden">
								{ __( 'Actions', 'appideas-email-holinator' ) }
							</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{ items.map( ( item ) => (
						<LogRow
							key={ item.id }
							item={ item }
							onOpen={ onOpen }
							onDelete={ onDelete }
						/>
					) ) }
				</tbody>
			</Table>
			{ refreshing && (
				<div className="aieh-log-table__overlay">
					<Spinner animation="border" role="status">
						<span className="visually-hidden">
							{ __( 'Loading…', 'appideas-email-holinator' ) }
						</span>
					</Spinner>
				</div>
			) }
		</div>
	);
}

/**
 * One clickable column heading, and its sort indicator.
 *
 * @param {Object}   props        Component props.
 * @param {string}   props.column This column's sort key.
 * @param {string}   props.label  The column's visible name.
 * @param {boolean}  props.active Whether the log is currently sorted by this column.
 * @param {string}   props.order  'asc' or 'desc' — read only when `active`.
 * @param {Function} props.onSort Called with `column` when this header is chosen.
 * @return {JSX.Element} The rendered header cell.
 */
function SortableHeader( { column, label, active, order, onSort } ) {
	return (
		<th scope="col">
			<Button
				type="button"
				variant="link"
				className="aieh-log-table__sort"
				onClick={ () => onSort( column ) }
			>
				{ label }
				<SortIndicator active={ active } order={ order } />
			</Button>
		</th>
	);
}

/**
 * A column's sort state: one caret, full opacity, pointing the active
 * direction — or both carets, stacked and faint, hinting the column can be
 * sorted.
 *
 * @param {Object}  props        Component props.
 * @param {boolean} props.active Whether this column is the one the log is sorted by.
 * @param {string}  props.order  'asc' or 'desc' — read only when `active`.
 * @return {JSX.Element} The rendered indicator.
 */
function SortIndicator( { active, order } ) {
	if ( active ) {
		const Caret = ORDER_ASC === order ? CaretUpFill : CaretDownFill;

		return (
			<Caret
				className="aieh-log-table__sort-icon aieh-log-table__sort-icon--active"
				aria-hidden="true"
			/>
		);
	}

	return (
		<span className="aieh-log-table__sort-icons">
			<CaretUpFill
				className="aieh-log-table__sort-icon"
				aria-hidden="true"
			/>
			<CaretDownFill
				className="aieh-log-table__sort-icon"
				aria-hidden="true"
			/>
		</span>
	);
}

/**
 * One message in the list.
 *
 * The whole row answers a click because that is what a list of messages does,
 * and the subject is a real button as well so the row is reachable from the
 * keyboard rather than by mouse alone.
 *
 * @param {Object}   props          Component props.
 * @param {Object}   props.item     The message.
 * @param {Function} props.onOpen   Called with the message id when the row is chosen.
 * @param {Function} props.onDelete Called with the message id when its bin is pressed.
 * @return {JSX.Element} The rendered row.
 */
function LogRow( { item, onOpen, onDelete } ) {
	const subject =
		item.subject || __( '(no subject)', 'appideas-email-holinator' );

	return (
		<tr className="aieh-log-table__row" onClick={ () => onOpen( item.id ) }>
			<td className="aieh-log-table__date">{ item.date_display }</td>
			<td className="aieh-log-table__recipients">
				{ item.recipients.join( ', ' ) }
			</td>
			<td className="aieh-log-table__subject">
				<Button
					variant="link"
					className="aieh-log-table__open"
					onClick={ () => onOpen( item.id ) }
				>
					{ subject }
				</Button>
				{ 0 < item.attachments.length && (
					<Paperclip
						className="aieh-log-table__clip"
						aria-label={ sprintf(
							/* translators: %d: number of attachments. */
							_n(
								'%d attachment',
								'%d attachments',
								item.attachments.length,
								'appideas-email-holinator'
							),
							item.attachments.length
						) }
					/>
				) }
			</td>
			<td className="aieh-log-table__status">
				<StatusBadge status={ item.status } />
			</td>
			<td className="aieh-log-table__actions">
				<Button
					variant="link"
					className="aieh-log-table__delete"
					// The row itself opens the message, and pressing the bin is
					// not a quieter way of asking for that.
					onClick={ ( event ) => {
						event.stopPropagation();
						onDelete( item.id );
					} }
					aria-label={ sprintf(
						/* translators: %s: the message's subject line. */
						__( 'Delete “%s”', 'appideas-email-holinator' ),
						subject
					) }
				>
					<Trash3 aria-hidden="true" />
				</Button>
			</td>
		</tr>
	);
}

export { LogTable };
export default LogTable;
