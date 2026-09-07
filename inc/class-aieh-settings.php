<?php
/**
 * Plugin settings: capability, option storage, and activation defaults.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Owns the plugin's option storage, capability, and activation defaults.
 *
 * The two switches are otherwise entirely an administrator's choice, with one
 * deliberate exception: AIEH_PERMAHOLE and AIEH_PERMALOG, set true in
 * wp-config.php, force BLOCK_EMAIL and LOG_EMAIL on and out of anyone's
 * control. See is_forced() — get() and update() both read it, so a forced
 * switch is on everywhere its stored value would otherwise be read, and
 * nothing written through update() can turn it back off.
 */
class AIEH_Settings {

	/**
	 * Capability required to manage this plugin's admin screen and REST routes.
	 *
	 * @var string
	 */
	const CAPABILITY = 'manage_options';

	/**
	 * Option key holding this plugin's settings array.
	 *
	 * @var string
	 */
	const OPTION_KEY = 'aieh_settings';

	/**
	 * Setting key: hold outbound mail rather than letting it leave the site.
	 *
	 * Snake_case, and the same spelling in storage, in the REST body, and in the
	 * rendered markup — core's own REST fields read this way, and one spelling
	 * end to end means there is no mapping layer to drift.
	 *
	 * @var string
	 */
	const BLOCK_EMAIL = 'block_email';

	/**
	 * Setting key: record outbound mail.
	 *
	 * @var string
	 */
	const LOG_EMAIL = 'log_email';

	/**
	 * The wp-config.php constant that, defined and true, forces BLOCK_EMAIL on
	 * and out of the administrator's control.
	 *
	 * For a developer who imports production data onto a dev site and does not
	 * always remember to switch outbound mail back off — a constant they set
	 * once outranks a switch they might forget.
	 *
	 * @var string
	 */
	const ENV_FORCE_BLOCK_EMAIL = 'AIEH_PERMAHOLE';

	/**
	 * The wp-config.php constant that, defined and true, forces LOG_EMAIL on
	 * and out of the administrator's control.
	 *
	 * @var string
	 */
	const ENV_FORCE_LOG_EMAIL = 'AIEH_PERMALOG';

	/**
	 * Derived state: mail is being held.
	 *
	 * The three states are mutually exclusive and ordered by severity, so one
	 * word describes what Holinator is doing without a caller re-deriving it
	 * from the two switches. Every surface that paints the state builds its
	 * class name as `<block>--<state>`, so this list is the whole contract.
	 *
	 * @var string
	 */
	const STATE_BLOCKING = 'blocking';

	/**
	 * Derived state: mail is leaving, and being recorded on its way out.
	 *
	 * @var string
	 */
	const STATE_LOGGING = 'logging';

	/**
	 * Derived state: Holinator is not touching outbound mail.
	 *
	 * @var string
	 */
	const STATE_IDLE = 'idle';

	/**
	 * Returns the capability that guards this plugin's screen and routes.
	 *
	 * A method rather than the bare constant so every caller picks up a future
	 * context-dependent tightening (multisite, for one) in a single edit.
	 *
	 * @return string The required capability.
	 */
	public static function capability() {
		return self::CAPABILITY;
	}

	/**
	 * Returns the settings this plugin starts life with.
	 *
	 * Both switches start off. Activating a plugin must never change what a
	 * site does with its mail until an administrator asks it to — holding a
	 * message nobody chose to hold is the failure this plugin exists to avoid
	 * causing.
	 *
	 * @return array<string, bool> The default settings.
	 */
	public static function defaults() {
		return array(
			self::BLOCK_EMAIL => false,
			self::LOG_EMAIL   => false,
		);
	}

	/**
	 * Reads the stored settings, merged over the defaults.
	 *
	 * @return array<string, mixed> The current settings, forced switches included.
	 */
	public static function get() {
		return array_merge( self::stored(), self::forced_overrides() );
	}

	/**
	 * Reads the settings actually in storage, merged over the defaults.
	 *
	 * Deliberately blind to the wp-config overrides — the value update() must
	 * patch and persist is what an administrator last chose, not the forced
	 * answer get() hands everyone else, or removing the constant later would
	 * not restore it.
	 *
	 * @return array<string, mixed> The stored settings.
	 */
	private static function stored() {
		$stored = get_option( self::OPTION_KEY, array() );

		if ( ! is_array( $stored ) ) {
			$stored = array();
		}

		return array_merge( self::defaults(), $stored );
	}

	/**
	 * Writes the switches this plugin owns, leaving every other stored key alone.
	 *
	 * Only keys named in defaults() are taken from `$values`, so a caller can
	 * never write a key the plugin does not know about — and never has to send
	 * the whole settings array to change one switch. A switch forced on by a
	 * wp-config constant is skipped here as well as on screen: the constant is
	 * the one that decides, so nothing sent by a caller can be stored over it.
	 *
	 * @param array<string, mixed> $values Settings to write, keyed as defaults() is.
	 * @return array<string, mixed> The settings as they now stand.
	 */
	public static function update( array $values ) {
		$settings = self::stored();
		$forced   = self::forced_overrides();

		foreach ( array_keys( self::defaults() ) as $key ) {
			if ( array_key_exists( $key, $forced ) || ! array_key_exists( $key, $values ) ) {
				continue;
			}

			$settings[ $key ] = (bool) $values[ $key ];
		}

		update_option( self::OPTION_KEY, $settings );

		return array_merge( $settings, $forced );
	}

	/**
	 * Whether a setting is forced on by a wp-config.php constant, and so is out
	 * of the administrator's control.
	 *
	 * @param string $key One of the setting keys defaults() names.
	 * @return bool True when the matching ENV_FORCE_* constant is defined and true.
	 */
	public static function is_forced( $key ) {
		$constant_name = self::force_constant( $key );

		return '' !== $constant_name && defined( $constant_name ) && constant( $constant_name );
	}

	/**
	 * Names the wp-config.php constant that can force one setting on.
	 *
	 * @param string $key One of the setting keys defaults() names.
	 * @return string The constant's name, or '' when the key has none.
	 */
	private static function force_constant( $key ) {
		$map = array(
			self::BLOCK_EMAIL => self::ENV_FORCE_BLOCK_EMAIL,
			self::LOG_EMAIL   => self::ENV_FORCE_LOG_EMAIL,
		);

		return isset( $map[ $key ] ) ? $map[ $key ] : '';
	}

	/**
	 * Reduces every setting's wp-config override to the switches it forces on.
	 *
	 * @return array<string, true> Forced setting keys, mapped to true.
	 */
	private static function forced_overrides() {
		$forced = array();

		foreach ( array_keys( self::defaults() ) as $key ) {
			if ( self::is_forced( $key ) ) {
				$forced[ $key ] = true;
			}
		}

		return $forced;
	}

	/**
	 * Whether outbound mail is being held.
	 *
	 * @param array<string, mixed>|null $settings Settings to read, or null to load them.
	 * @return bool True when mail must not leave the site.
	 */
	public static function is_blocking( $settings = null ) {
		if ( ! is_array( $settings ) ) {
			$settings = self::get();
		}

		return ! empty( $settings[ self::BLOCK_EMAIL ] );
	}

	/**
	 * Whether outbound mail is being recorded.
	 *
	 * Independent of is_blocking(): the switches say what they say, so mail that
	 * is held while this one is off leaves no record at all.
	 *
	 * @param array<string, mixed>|null $settings Settings to read, or null to load them.
	 * @return bool True when messages are written to the log.
	 */
	public static function is_logging( $settings = null ) {
		if ( ! is_array( $settings ) ) {
			$settings = self::get();
		}

		return ! empty( $settings[ self::LOG_EMAIL ] );
	}

	/**
	 * Reduces the two switches to the one word that describes what Holinator does.
	 *
	 * Blocking outranks logging: an administrator who has switched both on is
	 * told the more consequential of the two, because that is the one that
	 * changes whether a message arrives.
	 *
	 * @param array<string, mixed>|null $settings Settings to read, or null to load them.
	 * @return string One of the STATE_* constants.
	 */
	public static function state( $settings = null ) {
		if ( ! is_array( $settings ) ) {
			$settings = self::get();
		}

		if ( self::is_blocking( $settings ) ) {
			return self::STATE_BLOCKING;
		}

		if ( self::is_logging( $settings ) ) {
			return self::STATE_LOGGING;
		}

		return self::STATE_IDLE;
	}

	/**
	 * Seeds the settings option on activation, leaving an existing one alone.
	 *
	 * Hooked to register_activation_hook, so a deactivate/reactivate cycle must
	 * never reset an administrator's choices.
	 *
	 * @return void
	 */
	public static function on_activation() {
		if ( false === get_option( self::OPTION_KEY, false ) ) {
			add_option( self::OPTION_KEY, self::defaults() );
		}
	}
}
