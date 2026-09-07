<?php
/**
 * Pins Holinator's controls to the wp-admin toolbar.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Registers the toolbar node, and enqueues the assets that make it work.
 *
 * This plugin's controls are the two switches an administrator reaches for
 * most, so they live where every admin screen already is rather than behind a
 * menu item. The node itself carries only the product mark; hovering or
 * focusing it reveals the switches and a link to the full screen.
 *
 * The node is server-rendered, switches and all, so the stored choice is on the
 * screen the moment the page paints — there is no state for a script to fetch
 * and no moment where the toolbar shows the wrong answer.
 */
class AIEH_Admin_Bar {

	/**
	 * Toolbar node id. WordPress renders the list item as `wp-admin-bar-<id>`.
	 *
	 * @var string
	 */
	const NODE_ID = 'aieh-holinator';

	/**
	 * BEM block every class name in the toolbar node is built from.
	 *
	 * @var string
	 */
	const BLOCK = 'aieh-adminbar';

	/**
	 * Handle of the enqueued toolbar script.
	 *
	 * @var string
	 */
	const SCRIPT_HANDLE = 'aieh-adminbar';

	/**
	 * Handle of the enqueued toolbar stylesheet.
	 *
	 * @var string
	 */
	const STYLE_HANDLE = 'aieh-adminbar';

	/**
	 * Custom property carrying the product mark into the stylesheet.
	 *
	 * @var string
	 */
	const ICON_PROPERTY = '--aieh-adminbar-icon';

	/**
	 * Hook priority the node registers at.
	 *
	 * Later than every node core adds — the last of them, `wp_admin_bar_edit_menu`,
	 * runs at 80 — so Holinator sits at the end of the toolbar's left-hand group
	 * rather than in the middle of WordPress's own items.
	 *
	 * @var int
	 */
	const HOOK_PRIORITY = 100;

	/**
	 * Adds the Holinator node to the toolbar. Hooked to admin_bar_menu.
	 *
	 * @param WP_Admin_Bar $wp_admin_bar The toolbar being built.
	 * @return void
	 */
	public static function register_node( $wp_admin_bar ) {
		if ( ! self::is_available() ) {
			return;
		}

		$settings = AIEH_Settings::get();

		$wp_admin_bar->add_node(
			array(
				'id'    => self::NODE_ID,
				'title' => self::icon_markup(),
				'meta'  => array(
					// Nothing to navigate to: the node is a handle for the panel
					// below it, and needs to be reachable without a mouse.
					'tabindex' => 0,
					'class'    => self::BLOCK . ' ' . self::state_class( AIEH_Settings::state( $settings ) ),
					'html'     => self::panel_markup( $settings ),
				),
			)
		);
	}

	/**
	 * Enqueues the toolbar's stylesheet and script. Hooked to admin_enqueue_scripts.
	 *
	 * @param string $hook_suffix Hook suffix of the current admin page.
	 * @return void
	 */
	public static function enqueue_assets( $hook_suffix ) {
		if ( ! self::is_available() ) {
			return;
		}

		// `dashicons` carries the arrow on the panel's link. wp-admin always
		// has it, but naming it keeps the stylesheet's dependency honest.
		wp_enqueue_style(
			self::STYLE_HANDLE,
			AIEH_URI . 'app/dist/adminbar.css',
			array( 'dashicons' ),
			AIEH_ASSET_VERSION
		);

		self::inject_icon();

		wp_enqueue_script(
			self::SCRIPT_HANDLE,
			AIEH_URI . 'app/dist/adminbar.js',
			array( 'wp-i18n' ),
			AIEH_ASSET_VERSION,
			true
		);

		wp_set_script_translations( self::SCRIPT_HANDLE, 'appideas-email-holinator' );

		// The SPA prints a superset of this payload under the same name, so on
		// its own screen printing it again would only be a second answer to the
		// same question.
		if ( ! AIEH_Admin::is_plugin_screen( $hook_suffix ) ) {
			self::inject_config();
		}
	}

	/**
	 * Returns the modifier class that paints one state.
	 *
	 * Built by convention rather than looked up, so a state added to
	 * AIEH_Settings needs a stylesheet rule and nothing else.
	 *
	 * @param string $state One of the AIEH_Settings STATE_* constants.
	 * @return string The modifier class name.
	 */
	public static function state_class( $state ) {
		return self::BLOCK . '--' . $state;
	}

	/**
	 * Whether the toolbar node should exist on this request.
	 *
	 * `is_admin()` first, and it is load-bearing: `admin_bar_menu` fires on the
	 * front end too, but this node's stylesheet is enqueued on
	 * `admin_enqueue_scripts` and never gets there. Registering without it
	 * printed the panel unstyled into the top of the site.
	 *
	 * @return bool True when this is wp-admin, the toolbar is showing, and the user may use it.
	 */
	private static function is_available() {
		return is_admin()
			&& is_admin_bar_showing()
			&& current_user_can( AIEH_Settings::capability() );
	}

	/**
	 * Builds the node's visible content: the product mark, and a name for it.
	 *
	 * @return string The node title markup.
	 */
	private static function icon_markup() {
		return sprintf(
			'<span class="%1$s__icon" aria-hidden="true"></span><span class="screen-reader-text">%2$s</span>',
			esc_attr( self::BLOCK ),
			esc_html__( 'Holinator email controls', 'appideas-email-holinator' )
		);
	}

	/**
	 * Builds the panel the node reveals: the two switches, and a way to the screen.
	 *
	 * @param array<string, mixed> $settings The current settings.
	 * @return string The panel markup.
	 */
	private static function panel_markup( array $settings ) {
		$switches = AIEH_Toggle_Switch::render(
			array(
				'name'    => AIEH_Settings::BLOCK_EMAIL,
				'label'   => __( 'Block emails', 'appideas-email-holinator' ),
				'checked' => ! empty( $settings[ AIEH_Settings::BLOCK_EMAIL ] ),
				'tone'    => AIEH_Toggle_Switch::TONE_DANGER,
				'locked'  => AIEH_Settings::is_forced( AIEH_Settings::BLOCK_EMAIL ),
			)
		);

		$switches .= AIEH_Toggle_Switch::render(
			array(
				'name'    => AIEH_Settings::LOG_EMAIL,
				'label'   => __( 'Log emails', 'appideas-email-holinator' ),
				'checked' => ! empty( $settings[ AIEH_Settings::LOG_EMAIL ] ),
				'tone'    => AIEH_Toggle_Switch::TONE_WARNING,
				'locked'  => AIEH_Settings::is_forced( AIEH_Settings::LOG_EMAIL ),
			)
		);

		// `hidden` rather than a stylesheet alone: the panel is inert markup
		// until CSS positions it, and a stylesheet that never arrives must
		// degrade to nothing on screen rather than to a slab of loose text.
		return sprintf(
			'<div class="%1$s__panel" hidden>' .
				'<div class="%1$s__header">' .
					'<span class="%1$s__mark" aria-hidden="true"></span>' .
					'<span class="%1$s__name">%2$s</span>' .
				'</div>' .
				'<div class="%1$s__body">' .
					'<div class="%1$s__controls">%3$s</div>' .
					'<p class="%1$s__message" role="status" aria-live="polite"></p>' .
				'</div>' .
				'<a class="%1$s__link" href="%4$s">' .
					'<span class="%1$s__link-label">%5$s</span>' .
					'<span class="dashicons dashicons-arrow-right-alt2" aria-hidden="true"></span>' .
				'</a>' .
			'</div>',
			esc_attr( self::BLOCK ),
			esc_html( AIEH_Admin::MENU_LABEL ),
			$switches,
			esc_url( AIEH_Admin::page_url() ),
			esc_html__( 'Dashboard', 'appideas-email-holinator' )
		);
	}

	/**
	 * Hands the product mark to the stylesheet as a custom property.
	 *
	 * The toolbar is not repainted by wp-admin's svg-painter — that only touches
	 * the admin menu — so the mark is worn as a mask and coloured by CSS, which
	 * is what lets one file paint it black on orange, white on red, and the
	 * toolbar's own grey otherwise. The data URI is the constant AdminTest
	 * already holds to the generated SVG, so there is still one source for it.
	 *
	 * @return void
	 */
	private static function inject_icon() {
		wp_add_inline_style(
			self::STYLE_HANDLE,
			sprintf(
				'#wpadminbar{%1$s:url("%2$s")}',
				self::ICON_PROPERTY,
				AIEH_Admin::MENU_ICON
			)
		);
	}

	/**
	 * Injects the window.AIEHConfig payload the toolbar script needs.
	 *
	 * Deliberately the two keys the transport reads and no more: this prints
	 * into every admin page, and nothing else on the toolbar has a use for the
	 * rest of what the SPA is told.
	 *
	 * @return void
	 */
	private static function inject_config() {
		$config = array(
			'nonce'  => wp_create_nonce( 'wp_rest' ),
			'apiUrl' => rest_url( AIEH_API::REST_NAMESPACE . '/' ),
		);

		wp_add_inline_script(
			self::SCRIPT_HANDLE,
			'window.AIEHConfig = ' . wp_json_encode( $config ) . ';',
			'before'
		);
	}
}
