<?php
/**
 * REST callbacks for the two switches the admin bar carries.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Reads and writes this plugin's settings over REST.
 *
 * Transport only: what the switches mean, what they default to, and how they
 * reduce to a state all belong to AIEH_Settings. This class turns a request
 * into a call and a result into a response, and does nothing else.
 */
class AIEH_Settings_Controller {

	/**
	 * Response field carrying the derived state, alongside the switches themselves.
	 *
	 * Sent so no client has to re-derive which of the two switches wins — the
	 * server already decided, and a second implementation of that rule is a
	 * second place for it to be wrong.
	 *
	 * @var string
	 */
	const FIELD_STATE = 'state';

	/**
	 * Returns the settings as they currently stand.
	 *
	 * @return WP_REST_Response The stored settings and the state they produce.
	 */
	public static function index() {
		return new WP_REST_Response( self::payload( AIEH_Settings::get() ), 200 );
	}

	/**
	 * Writes both switches and returns the settings as they now stand.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response The stored settings and the state they produce.
	 */
	public static function update( WP_REST_Request $request ) {
		$values = array();

		foreach ( array_keys( AIEH_Settings::defaults() ) as $key ) {
			$values[ $key ] = $request->get_param( $key );
		}

		return new WP_REST_Response( self::payload( AIEH_Settings::update( $values ) ), 200 );
	}

	/**
	 * Shapes a settings array into the response body.
	 *
	 * @param array<string, mixed> $settings The stored settings.
	 * @return array<string, mixed> The response body.
	 */
	private static function payload( array $settings ) {
		$payload = array();

		foreach ( array_keys( AIEH_Settings::defaults() ) as $key ) {
			$payload[ $key ] = ! empty( $settings[ $key ] );
		}

		$payload[ self::FIELD_STATE ] = AIEH_Settings::state( $settings );

		return $payload;
	}
}
