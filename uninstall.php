<?php
/**
 * Uninstall handler — removes everything the plugin ever stored.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;
defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

require_once __DIR__ . '/inc/class-aieh-settings.php';
require_once __DIR__ . '/inc/class-aieh-mail-log.php';

/**
 * Deletes every option and table this plugin created, on every site a
 * network-activated install has.
 *
 * WordPress runs this file exactly once, in whatever single site's context
 * the "Delete" action happened to be requested from — nothing in core loops
 * a network's other sites on a plugin's behalf. The settings option and the
 * log table are both per-site ($wpdb->prefix), so without this loop a
 * network-wide uninstall would clean only that one site and leave every
 * other site's table and options behind for good.
 *
 * @return void
 */
function aieh_uninstall() {
	if ( ! is_multisite() ) {
		aieh_uninstall_site();
		return;
	}

	// `number => 0` is what removes the limit: WP_Site_Query defaults to 100,
	// so the plain call cleaned the first hundred sites of a network and left
	// every site after them holding this plugin's table and options for good.
	$every_site = get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	);

	foreach ( $every_site as $site_id ) {
		switch_to_blog( $site_id );
		aieh_uninstall_site();
		restore_current_blog();
	}
}

/**
 * Deletes every option and table this plugin created on the current site.
 *
 * Every new storage key must be added here as it is introduced: an uninstall
 * that leaves rows behind is a wp.org review finding, not just untidiness.
 *
 * @return void
 */
function aieh_uninstall_site() {
	$options = array(
		AIEH_Settings::OPTION_KEY,
		AIEH_Mail_Log::DB_VERSION_OPTION,
	);

	foreach ( $options as $option ) {
		delete_option( $option );
	}

	AIEH_Mail_Log::drop();
}

aieh_uninstall();
