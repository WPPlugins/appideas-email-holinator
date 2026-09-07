import { __, sprintf } from '@wordpress/i18n';

/**
 * The transport layer, and the only place in the app that calls `fetch`.
 * Read at module scope so no caller has to thread credentials through: the
 * payload is printed before this bundle runs.
 */
const { apiUrl, nonce } = window.AIEHConfig || {};

/**
 * Performs an authenticated fetch against this plugin's REST namespace.
 *
 * @param {string} path    Route path relative to the plugin's REST namespace (no leading slash).
 * @param {Object} options Fetch options; `headers` are merged with the defaults.
 * @return {Promise<*>} Resolves with the parsed JSON body, or null for a 204 response.
 */
async function apiFetch( path, options = {} ) {
	const url = `${ apiUrl }${ path }`;
	const headers = {
		'Content-Type': 'application/json',
		'X-WP-Nonce': nonce,
		...( options.headers || {} ),
	};

	// Fixed fields sit after the spread so no caller can drop the credentials.
	const response = await fetch( url, {
		...options,
		credentials: 'same-origin',
		headers,
	} );

	if ( ! response.ok ) {
		let message = sprintf(
			/* translators: %d: HTTP status code. */
			__( 'Request failed with status %d', 'appideas-email-holinator' ),
			response.status
		);
		try {
			const body = await response.json();
			message = body.message || message;
		} catch ( parseError ) {
			// Response body wasn't JSON; fall back to the status-based message.
		}
		throw new Error( message );
	}

	if ( 204 === response.status ) {
		return null;
	}

	try {
		return await response.json();
	} catch ( parseError ) {
		throw new Error(
			__(
				'The server returned an unreadable response.',
				'appideas-email-holinator'
			)
		);
	}
}

export { apiFetch };
export default apiFetch;
