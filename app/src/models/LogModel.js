import BaseModel from './BaseModel';
import {
	LOG_ROUTE,
	LOG_EXPORT_ROUTE,
	LOG_PER_PAGE,
	ORDERBY_DATE,
	ORDER_DESC,
} from '../constants';

/**
 * Data access for the mail log.
 *
 * Static methods and no React import, as every model here: this is the layer
 * between the transport and a controller hook, and nothing about it is stateful.
 */
class LogModel extends BaseModel {
	/**
	 * Fetches one page of logged messages, newest first by default.
	 *
	 * @param {Object} [options]         Query options.
	 * @param {number} [options.page]    One-based page number.
	 * @param {number} [options.perPage] Rows the page holds.
	 * @param {string} [options.search]  Filters to messages whose recipients or subject contain this text.
	 * @param {string} [options.orderby] Which column to sort by.
	 * @param {string} [options.order]   'asc' or 'desc'.
	 * @return {Promise<Object>} Resolves with `{ items, total, pages, page }`.
	 */
	static async getAll( {
		page = 1,
		perPage = LOG_PER_PAGE,
		search = '',
		orderby = ORDERBY_DATE,
		order = ORDER_DESC,
	} = {} ) {
		const query = new URLSearchParams( {
			page: String( page ),
			per_page: String( perPage ),
			search,
			orderby,
			order,
		} );

		return BaseModel.get( `${ LOG_ROUTE }?${ query }` );
	}

	/**
	 * Fetches every logged message matching a search — no paging. Built for
	 * CSV export, where the point is to carry off everything that matches.
	 *
	 * @param {Object} [options]         Query options.
	 * @param {string} [options.search]  Filters to messages whose recipients or subject contain this text.
	 * @param {string} [options.orderby] Which column to sort by.
	 * @param {string} [options.order]   'asc' or 'desc'.
	 * @return {Promise<Object>} Resolves with `{ items }`.
	 */
	static async exportAll( {
		search = '',
		orderby = ORDERBY_DATE,
		order = ORDER_DESC,
	} = {} ) {
		const query = new URLSearchParams( { search, orderby, order } );

		return BaseModel.get( `${ LOG_EXPORT_ROUTE }?${ query }` );
	}

	/**
	 * Fetches one logged message, body and headers included.
	 *
	 * @param {number|string} id The message's id.
	 * @return {Promise<Object>} Resolves with the stored message.
	 */
	static async find( id ) {
		return BaseModel.get( `${ LOG_ROUTE }/${ encodeURIComponent( id ) }` );
	}

	/**
	 * Deletes one logged message.
	 *
	 * @param {number|string} id The message's id.
	 * @return {Promise<Object>} Resolves with `{ deleted, id }`.
	 */
	static async remove( id ) {
		return BaseModel.delete(
			`${ LOG_ROUTE }/${ encodeURIComponent( id ) }`
		);
	}

	/**
	 * Sends one stored message again, exactly as it was stored.
	 *
	 * @param {number|string} id The message's id.
	 * @return {Promise<Object>} Resolves with `{ id, to, steps, result, error }`.
	 */
	static async resend( id ) {
		return BaseModel.post(
			`${ LOG_ROUTE }/${ encodeURIComponent( id ) }/resend`
		);
	}
}

export { LogModel };
export default LogModel;
