<?php
/**
 * HTML shell for the Admin SPA mount point.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

?>
<div class="wrap aieh-admin-screen">
	<?php // wp-admin's own JS relocates stray notices to just after .wp-header-end, so keeping both outside the mount keeps foreign markup out of the React tree. ?>
	<h1 class="screen-reader-text aieh-admin-screen__title">
		<?php esc_html_e( 'Holinator', 'appideas-email-holinator' ); ?>
	</h1>
	<hr class="wp-header-end">
	<div id="aieh-admin-app" class="aieh-admin-app">
		<noscript>
			<?php esc_html_e( 'Holinator requires JavaScript to be enabled in your browser.', 'appideas-email-holinator' ); ?>
		</noscript>
	</div>
</div>
