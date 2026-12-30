<?php
/**
 * Plugin Name: APPideas Email Holinator
 * Plugin URI:  https://appideas.com/email-holinator/
 * Description: Hold outbound email before it leaves this site, and keep a log of what was stopped.
 * Version:     1.4.0
 * Author:      appideasdotcom
 * Author URI:  https://appideas.com
 * License:     GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: appideas-email-holinator
 * Requires at least: 6.6
 * Requires PHP: 7.4
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

define( 'AIEH_VERSION', '1.4.0' );
define( 'AIEH_FILE', __FILE__ );
define( 'AIEH_PATH', plugin_dir_path( __FILE__ ) );
define( 'AIEH_URI', plugin_dir_url( __FILE__ ) );

// Production: stable version string so browsers cache across pages.
// Any other environment type: current timestamp so every page load fetches fresh assets.
define(
	'AIEH_ASSET_VERSION',
	'production' === wp_get_environment_type() ? AIEH_VERSION : (string) time()
);

require_once AIEH_PATH . 'inc/class-aieh-settings.php';
require_once AIEH_PATH . 'inc/class-aieh-mail-log.php';
require_once AIEH_PATH . 'inc/class-aieh-loader.php';

register_activation_hook( __FILE__, array( 'AIEH_Settings', 'on_activation' ) );
register_activation_hook( __FILE__, array( 'AIEH_Mail_Log', 'install' ) );

add_action( 'plugins_loaded', array( 'AIEH_Loader', 'init' ) );
