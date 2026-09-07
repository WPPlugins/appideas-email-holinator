import { __ } from '@wordpress/i18n';
import { STATUS_LABELS } from '../constants';

/**
 * Leading characters a spreadsheet reads as the start of a formula. Guarded
 * against CSV formula injection (CWE-1236): a subject or display name in this
 * log frequently originates from someone other than the site owner, so it is
 * not trusted not to start with one.
 */
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

/**
 * Escapes one CSV field: neutralises a leading formula trigger, then quotes
 * the field when it holds a comma, quote, or newline.
 *
 * @param {*} value The field's value.
 * @return {string} The field, ready to sit between two commas.
 */
function escapeField( value ) {
	const text = String( value ?? '' );
	const guarded = FORMULA_TRIGGER.test( text ) ? `'${ text }` : text;

	return /["\n,]/.test( guarded )
		? `"${ guarded.replace( /"/g, '""' ) }"`
		: guarded;
}

/**
 * Renders the log's summary rows as CSV text, one message a row.
 *
 * Carries every field the list route sends, not only the ones the table
 * shows — an export is read outside the screen it came from.
 *
 * @param {Object[]} items Summary rows, as the log's list and export routes send them.
 * @return {string} CSV text: a header row, then one row per message, CRLF-terminated.
 */
function rowsToCsv( items ) {
	const header = [
		__( 'Date', 'appideas-email-holinator' ),
		__( 'To', 'appideas-email-holinator' ),
		__( 'Subject', 'appideas-email-holinator' ),
		__( 'Status', 'appideas-email-holinator' ),
		__( 'From', 'appideas-email-holinator' ),
		__( 'Attachments', 'appideas-email-holinator' ),
		__( 'Error', 'appideas-email-holinator' ),
	];

	const rows = items.map( ( item ) => [
		item.date_display,
		item.recipients.join( '; ' ),
		item.subject,
		STATUS_LABELS[ item.status ] || item.status,
		item.from_email,
		item.attachments.join( '; ' ),
		item.error,
	] );

	return [ header, ...rows ]
		.map( ( row ) => row.map( escapeField ).join( ',' ) )
		.join( '\r\n' );
}

export { rowsToCsv };
export default rowsToCsv;
