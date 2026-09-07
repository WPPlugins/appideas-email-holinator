<?php
/**
 * Static loader: wires up plugin includes and WordPress hooks.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Bootstraps the plugin's includes and hooks.
 */
class AIEH_Loader {

	/**
	 * Loads includes and registers hooks. Hooked to plugins_loaded.
	 *
	 * @return void
	 */
	public static function init() {
		self::includes();
		self::hooks();

		// Not a hook: the interceptor registered a line above may be asked to
		// store a message on this very request, and an upgraded plugin whose
		// activation hook ran long ago has no other moment to build its table.
		AIEH_Mail_Log::maybe_install();
	}

	/**
	 * Requires every plugin class file.
	 *
	 * @return void
	 */
	private static function includes() {
		require_once AIEH_PATH . 'inc/class-aieh-admin.php';
		require_once AIEH_PATH . 'inc/class-aieh-toggle-switch.php';
		require_once AIEH_PATH . 'inc/class-aieh-admin-bar.php';
		require_once AIEH_PATH . 'inc/class-aieh-settings-controller.php';
		require_once AIEH_PATH . 'inc/class-aieh-mail-log.php';
		require_once AIEH_PATH . 'inc/class-aieh-mail-interceptor.php';
		require_once AIEH_PATH . 'inc/class-aieh-log-controller.php';
		require_once AIEH_PATH . 'inc/class-aieh-test-email-controller.php';
		require_once AIEH_PATH . 'inc/class-aieh-api.php';
	}

	/**
	 * Registers WordPress hooks.
	 *
	 * @return void
	 */
	private static function hooks() {
		add_action( 'admin_menu', array( 'AIEH_Admin', 'register_menu' ) );
		add_action( 'admin_enqueue_scripts', array( 'AIEH_Admin', 'enqueue_assets' ) );
		add_action(
			'admin_bar_menu',
			array( 'AIEH_Admin_Bar', 'register_node' ),
			AIEH_Admin_Bar::HOOK_PRIORITY
		);
		add_action( 'admin_enqueue_scripts', array( 'AIEH_Admin_Bar', 'enqueue_assets' ) );
		add_action( 'rest_api_init', array( 'AIEH_API', 'register_routes' ) );

		// Two filters, because no one of them sees every message: `wp_mail` is
		// the only hook a Mailgun-shaped wp_mail() replacement fires, and
		// `pre_wp_mail` the only one Post SMTP's fires. See AIEH_Mail_Interceptor.
		add_filter(
			'wp_mail',
			array( 'AIEH_Mail_Interceptor', 'on_wp_mail' ),
			AIEH_Mail_Interceptor::CAPTURE_PRIORITY
		);
		add_filter(
			'pre_wp_mail',
			array( 'AIEH_Mail_Interceptor', 'on_pre_wp_mail' ),
			AIEH_Mail_Interceptor::BLOCK_PRIORITY,
			2
		);
		// Twice on the same filter, at both ends: every callback on a filter
		// runs, so the decision taken first is only the decision that stands if
		// nothing hooked after it writes over the answer. 2 args: advanced
		// routing's decision depends on the recipient, not the global switch
		// alone, so this needs $atts too, the same as on_pre_wp_mail() does.
		add_filter(
			'pre_wp_mail',
			array( 'AIEH_Mail_Interceptor', 'enforce_hold' ),
			AIEH_Mail_Interceptor::CAPTURE_PRIORITY,
			2
		);
		add_action(
			'phpmailer_init',
			array( 'AIEH_Mail_Interceptor', 'on_phpmailer_init' ),
			AIEH_Mail_Interceptor::CAPTURE_PRIORITY
		);
		add_action( 'wp_mail_succeeded', array( 'AIEH_Mail_Interceptor', 'on_succeeded' ) );
		add_action( 'wp_mail_failed', array( 'AIEH_Mail_Interceptor', 'on_failed' ) );
	}
}
