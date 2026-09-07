import apiFetch from '../services/api';

/**
 * Base data-access class every resource model extends.
 *
 * Static methods only, and no React import ever: a model is the layer between
 * the transport and a controller hook, and nothing about it is stateful.
 */
class BaseModel {
	/**
	 * Performs a GET request against the plugin's REST namespace.
	 *
	 * @param {string} path Route path relative to the plugin's REST namespace.
	 * @return {Promise<*>} Resolves with the parsed JSON response body.
	 */
	static get( path ) {
		return apiFetch( path, { method: 'GET' } );
	}

	/**
	 * Performs a POST request against the plugin's REST namespace.
	 *
	 * @param {string} path Route path relative to the plugin's REST namespace.
	 * @param {Object} body Request payload, serialised as JSON.
	 * @return {Promise<*>} Resolves with the parsed JSON response body.
	 */
	static post( path, body = {} ) {
		return apiFetch( path, {
			method: 'POST',
			body: JSON.stringify( body ),
		} );
	}

	/**
	 * Performs a DELETE request against the plugin's REST namespace.
	 *
	 * @param {string} path Route path relative to the plugin's REST namespace.
	 * @return {Promise<*>} Resolves with the parsed JSON response body.
	 */
	static delete( path ) {
		return apiFetch( path, { method: 'DELETE' } );
	}
}

export { BaseModel };
export default BaseModel;
