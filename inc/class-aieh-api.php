<?php
/**
 * REST API surface for the Admin SPA.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Owns this plugin's REST namespace and the permission callback every route uses.
 *
 * Every route registers through this one table so it inherits the namespace and
 * the capability gate rather than arriving with a hand-rolled permission check,
 * and RouteRegistrationTest asserts the registered set against an approved list
 * — so a route cannot appear without someone naming it there on purpose.
 */
class AIEH_API {

	/**
	 * REST namespace every route in this plugin registers under.
	 *
	 * Not `NAMESPACE`: that is a reserved word in PHP and cannot name a constant.
	 *
	 * @var string
	 */
	const REST_NAMESPACE = 'aieh/v1';

	/**
	 * The argument definition every switch this plugin stores is declared with.
	 *
	 * @var array<string, mixed>
	 */
	const SWITCH_ARG = array(
		'type'              => 'boolean',
		'required'          => true,
		'sanitize_callback' => 'rest_sanitize_boolean',
	);

	/**
	 * Path of the one stored message a request names.
	 *
	 * @var string
	 */
	const MESSAGE_PATH = '/log/(?P<id>\d+)';

	/**
	 * Routes this plugin registers, as paths relative to the namespace.
	 *
	 * Two entries may share a path — register_rest_route() merges handlers onto
	 * one route — and that is how reading and deleting a message stay two
	 * callbacks that each do one thing.
	 *
	 * @var array[]
	 */
	const ROUTES = array(
		array(
			'path'     => '/settings',
			'methods'  => WP_REST_Server::READABLE,
			'callback' => array( 'AIEH_Settings_Controller', 'index' ),
		),
		array(
			'path'     => '/settings',
			'methods'  => WP_REST_Server::EDITABLE,
			'callback' => array( 'AIEH_Settings_Controller', 'update' ),
			'args'     => array(
				AIEH_Settings::BLOCK_EMAIL => self::SWITCH_ARG,
				AIEH_Settings::LOG_EMAIL   => self::SWITCH_ARG,
			),
		),
		array(
			'path'     => '/log',
			'methods'  => WP_REST_Server::READABLE,
			'callback' => array( 'AIEH_Log_Controller', 'index' ),
			'args'     => array(
				'page'     => AIEH_Log_Controller::PAGE_ARG,
				'per_page' => AIEH_Log_Controller::PER_PAGE_ARG,
				'search'   => AIEH_Log_Controller::SEARCH_ARG,
				'orderby'  => AIEH_Log_Controller::ORDERBY_ARG,
				'order'    => AIEH_Log_Controller::ORDER_ARG,
			),
		),
		array(
			'path'     => '/log/export',
			'methods'  => WP_REST_Server::READABLE,
			'callback' => array( 'AIEH_Log_Controller', 'export' ),
			'args'     => array(
				'search'  => AIEH_Log_Controller::SEARCH_ARG,
				'orderby' => AIEH_Log_Controller::ORDERBY_ARG,
				'order'   => AIEH_Log_Controller::ORDER_ARG,
			),
		),
		array(
			'path'     => self::MESSAGE_PATH,
			'methods'  => WP_REST_Server::READABLE,
			'callback' => array( 'AIEH_Log_Controller', 'show' ),
			'args'     => array(
				'id' => AIEH_Log_Controller::ID_ARG,
			),
		),
		array(
			'path'     => self::MESSAGE_PATH,
			'methods'  => WP_REST_Server::DELETABLE,
			'callback' => array( 'AIEH_Log_Controller', 'destroy' ),
			'args'     => array(
				'id' => AIEH_Log_Controller::ID_ARG,
			),
		),
		array(
			'path'     => self::MESSAGE_PATH . '/resend',
			'methods'  => WP_REST_Server::CREATABLE,
			'callback' => array( 'AIEH_Log_Controller', 'resend' ),
			'args'     => array(
				'id' => AIEH_Log_Controller::ID_ARG,
			),
		),
		array(
			'path'     => '/test-email',
			'methods'  => WP_REST_Server::CREATABLE,
			'callback' => array( 'AIEH_Test_Email_Controller', 'create' ),
			'args'     => array(
				'to' => AIEH_Test_Email_Controller::TO_ARG,
			),
		),
	);

	/**
	 * Registers every REST route. Hooked to rest_api_init.
	 *
	 * @return void
	 */
	public static function register_routes() {
		foreach ( self::ROUTES as $route ) {
			self::register_route( $route );
		}
	}

	/**
	 * Registers one route with this plugin's standard permission callback.
	 *
	 * @param array<string, mixed> $route Route definition: `path`, `methods`, `callback`, optional `args`.
	 * @return void
	 */
	private static function register_route( array $route ) {
		register_rest_route(
			self::REST_NAMESPACE,
			$route['path'],
			array(
				array(
					'methods'             => $route['methods'],
					'callback'            => $route['callback'],
					'permission_callback' => array( __CLASS__, 'require_capability' ),
					'args'                => isset( $route['args'] ) ? $route['args'] : array(),
				),
			)
		);
	}

	/**
	 * Permission callback: the SPA's routes are for administrators only.
	 *
	 * Returns WP_Error rather than false so the refusal carries a status and a
	 * message the SPA can surface. Never `__return_true` — there is no
	 * anonymous route in this plugin, and no documented exception.
	 *
	 * @return true|WP_Error True when the current user may proceed.
	 */
	public static function require_capability() {
		if ( current_user_can( AIEH_Settings::capability() ) ) {
			return true;
		}

		return new WP_Error(
			'aieh_forbidden',
			__( 'You do not have permission to manage Holinator.', 'appideas-email-holinator' ),
			array( 'status' => rest_authorization_required_code() )
		);
	}
}
