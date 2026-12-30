<?php
/**
 * Registers the wp-admin page, enqueues assets, and injects config for the Admin SPA.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Registers the plugin's Tools submenu page and enqueues the React app.
 */
class AIEH_Admin {

	/**
	 * Slug of the admin page.
	 *
	 * @var string
	 */
	const PAGE_SLUG = 'appideas-email-holinator';

	/**
	 * Label the admin menu entry carries.
	 *
	 * The product word alone, not the full plugin name: the menu is chrome an
	 * administrator scans, and "Holinator" is what they came looking for.
	 *
	 * @var string
	 */
	const MENU_LABEL = 'Holinator';

	/**
	 * The product mark, as the base64 SVG data URI wp-admin's svg-painter.js
	 * recolours.
	 *
	 * The screen sits under Tools rather than the top level, so nothing here
	 * reads this constant for the admin menu any more — only the toolbar mark
	 * (AIEH_Admin_Bar::inject_icon()) still does. Pasted rather than read at
	 * runtime because that recolouring only happens in this encoding, and
	 * assets/icons/mail-holinator-20.svg stays the source — AdminTest asserts
	 * the two still agree, so a regenerated icon cannot drift unnoticed.
	 *
	 * @var string
	 */
	const MENU_ICON = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIj4KICA8cGF0aCBkPSJNNC41LDUgSDIwLjUgQTIuNSwyLjUgMCAwIDEgMjMsNy41IFYxNS42MTYgQTcuOSw3LjkgMCAwIDAgMTcuMDA3LDE5IEg0LjUgQTIuNSwyLjUgMCAwIDEgMiwxNi41IFY3LjUgQTIuNSwyLjUgMCAwIDEgNC41LDUgWiBNNC4zLDcuOCBRNC4zLDcgNC45MzEsNy40OTIgTDExLjg2OSwxMi45MDggUTEyLjUsMTMuNCAxMy4xMzEsMTIuOTA4IEwyMC4wNjksNy40OTIgUTIwLjcsNyAyMC43LDcuOCBMMjAuNyw5LjEgUTIwLjcsOS45IDIwLjA2OSwxMC4zOTIgTDEzLjEzMSwxNS44MDggUTEyLjUsMTYuMyAxMS44NjksMTUuODA4IEw0LjkzMSwxMC4zOTIgUTQuMyw5LjkgNC4zLDkuMSBaIiBmaWxsPSJibGFjayIgZmlsbC1ydWxlPSJldmVub2RkIi8+CiAgPHBhdGggZD0iTTE3LjUsMjMuNSBhNiw2IDAgMSAwIDEyLDAgYTYsNiAwIDEgMCAtMTIsMCBaIE0xOS43LDIzLjUgYTMuOCwzLjggMCAxIDAgNy42LDAgYTMuOCwzLjggMCAxIDAgLTcuNiwwIFoiIGZpbGw9ImJsYWNrIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiLz4KICA8cGF0aCBkPSJNMjAuMTUsMjIuMzUgSDI2Ljg1IEExLjE1LDEuMTUgMCAwIDEgMjgsMjMuNSBWMjMuNSBBMS4xNSwxLjE1IDAgMCAxIDI2Ljg1LDI0LjY1IEgyMC4xNSBBMS4xNSwxLjE1IDAgMCAxIDE5LDIzLjUgVjIzLjUgQTEuMTUsMS4xNSAwIDAgMSAyMC4xNSwyMi4zNSBaIiBmaWxsPSJibGFjayIgdHJhbnNmb3JtPSJyb3RhdGUoLTQ1IDIzLjUgMjMuNSkiLz4KPC9zdmc+Cg==';

	/**
	 * Handle of the enqueued SPA bundle.
	 *
	 * @var string
	 */
	const SCRIPT_HANDLE = 'aieh-admin';

	/**
	 * WordPress script handles the SPA bundle needs loaded before it runs.
	 *
	 * React, ReactDOM and the JSX runtime are WordPress's own copies, never
	 * inlined into admin.js — this must match app/dist/admin.asset.php, and
	 * react-jsx-runtime is why the plugin requires WordPress 6.6.
	 *
	 * @var string[]
	 */
	const SCRIPT_DEPENDENCIES = array( 'react', 'react-dom', 'react-jsx-runtime', 'wp-i18n' );

	/**
	 * Handle of the enqueued SPA stylesheet.
	 *
	 * @var string
	 */
	const STYLE_HANDLE = 'aieh-admin';

	/**
	 * Hook suffix returned by add_submenu_page(), used to scope asset enqueueing.
	 *
	 * @var string
	 */
	private static $hook_suffix = '';

	/**
	 * Registers the admin page as a Tools submenu entry.
	 *
	 * The toolbar node (AIEH_Admin_Bar) already puts the two switches an
	 * administrator reaches for most on every screen, so the full log/tools
	 * screen does not need a top-level slot of its own — Tools is where a
	 * screen that is not reached for constantly belongs.
	 *
	 * @return void
	 */
	public static function register_menu() {
		self::$hook_suffix = add_submenu_page(
			'tools.php',
			__( 'Holinator', 'appideas-email-holinator' ),
			__( 'Holinator', 'appideas-email-holinator' ),
			AIEH_Settings::capability(),
			self::PAGE_SLUG,
			array( __CLASS__, 'render_page' )
		);
	}

	/**
	 * Returns the full URL of this plugin's admin page.
	 *
	 * A Tools submenu is reached through tools.php, not admin.php — the parent
	 * file a submenu is registered under is part of its working URL.
	 *
	 * @return string The admin page URL.
	 */
	public static function page_url() {
		return admin_url( 'tools.php?page=' . self::PAGE_SLUG );
	}

	/**
	 * Whether the given admin page is this plugin's own screen.
	 *
	 * An empty hook suffix means register_menu() has not run, and must never
	 * compare equal to an empty argument.
	 *
	 * @param string $hook_suffix Hook suffix of the current admin page.
	 * @return bool True when this is the screen the SPA mounts on.
	 */
	public static function is_plugin_screen( $hook_suffix ) {
		return '' !== self::$hook_suffix && self::$hook_suffix === $hook_suffix;
	}

	/**
	 * Enqueues the Admin SPA bundle on this plugin's admin page only.
	 *
	 * @param string $hook_suffix Hook suffix of the current admin page.
	 * @return void
	 */
	public static function enqueue_assets( $hook_suffix ) {
		if ( ! self::is_plugin_screen( $hook_suffix ) ) {
			return;
		}

		wp_enqueue_style(
			self::STYLE_HANDLE,
			AIEH_URI . 'app/dist/admin.css',
			array(),
			AIEH_ASSET_VERSION
		);

		wp_add_inline_style( self::STYLE_HANDLE, self::print_style() );

		wp_enqueue_script(
			self::SCRIPT_HANDLE,
			AIEH_URI . 'app/dist/admin.js',
			self::SCRIPT_DEPENDENCIES,
			AIEH_ASSET_VERSION,
			true
		);

		// Every string an admin reads lives in the bundle, so without this the
		// screen stays English however complete the translation files are.
		wp_set_script_translations( self::SCRIPT_HANDLE, 'appideas-email-holinator' );

		self::inject_config();

		/**
		 * Fires after the Admin SPA's own assets are enqueued, only on this
		 * plugin's own screen.
		 *
		 * A plugin that renders into this screen hooks here to enqueue its
		 * own bundle with self::SCRIPT_HANDLE as a dependency, so its script
		 * prints after (and therefore executes after) this one — the ordering
		 * window.AIEH's synchronous registration at module-eval time
		 * depends on. See app/src/extensions/publish.js.
		 *
		 * @since 0.2.0
		 * @param string $script_handle Handle of the SPA bundle to depend on.
		 */
		do_action( 'aieh_admin_enqueue_assets', self::SCRIPT_HANDLE );
	}

	/**
	 * The print rules the message modal's Print button relies on to hide
	 * wp-admin's own chrome around it.
	 *
	 * Every rule the SPA bundle itself emits is rewritten under
	 * `#aieh-admin-app` at build time (see `app/webpack.config.js`), on
	 * purpose — so that bundle has no way to reach `#wpadminbar` or
	 * `#adminmenumain`, which live outside that mount point entirely. Printing
	 * only the open dialog needs exactly that reach, so this one small,
	 * `@media print`-only block is attached here instead, via
	 * `wp_add_inline_style()` rather than the built bundle — it can never
	 * apply outside a print context, so it carries no risk to the screen
	 * itself.
	 *
	 * @return string The CSS.
	 */
	private static function print_style() {
		return '@media print {'
			. '#wpadminbar,#adminmenumain,#adminmenuback,#adminmenuwrap,#wpfooter,#screen-meta-links{display:none!important}'
			. 'html.wp-toolbar{padding-top:0!important}'
			. '#wpcontent,#wpbody-content{margin-left:0!important}'
			. '}';
	}

	/**
	 * Injects the window.AIEHConfig payload consumed by the React app.
	 *
	 * @return void
	 */
	private static function inject_config() {
		$current_user = wp_get_current_user();

		$config = array(
			'nonce'         => wp_create_nonce( 'wp_rest' ),
			'apiUrl'        => rest_url( AIEH_API::REST_NAMESPACE . '/' ),
			'adminUrl'      => admin_url(),
			'siteName'      => get_bloginfo( 'name' ),
			'pluginVersion' => AIEH_VERSION,
			'currentUser'   => array(
				'id'    => $current_user->ID,
				'name'  => $current_user->display_name,
				'email' => $current_user->user_email,
			),
		);

		/**
		 * Filters the config payload printed as window.AIEHConfig.
		 *
		 * Mirrors Site Syncinator's aiss_admin_config: a plugin that renders
		 * into this screen can carry its own values in the same payload rather
		 * than printing a second one. Nothing in this plugin reads anything
		 * added here.
		 *
		 * @since 0.2.0
		 * @param array<string, mixed> $config The config payload.
		 */
		$config = apply_filters( 'aieh_admin_config', $config );

		wp_add_inline_script(
			self::SCRIPT_HANDLE,
			'window.AIEHConfig = ' . wp_json_encode( $config ) . ';',
			'before'
		);
	}

	/**
	 * Renders the Admin SPA mount point.
	 *
	 * @return void
	 */
	public static function render_page() {
		require AIEH_PATH . 'templates/admin-app.php';
	}
}
