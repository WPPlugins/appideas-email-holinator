<?php
/**
 * The switch control, as one renderer every surface builds its toggles from.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Renders an on/off switch: a real checkbox, plus the track and thumb that show it.
 *
 * Presentational and stateless — it is handed a value and returns markup. What
 * the switch means, where the value came from, and what happens when it changes
 * are all somebody else's job.
 *
 * The look lives in one place too: `app/src/components/ToggleSwitch/ToggleSwitch.css`
 * carries the class names below and nothing else does, so the switch is the same
 * control wherever it is rendered from.
 */
class AIEH_Toggle_Switch {

	/**
	 * BEM block this control's class names are built from.
	 *
	 * @var string
	 */
	const BLOCK = 'aieh-toggle-switch';

	/**
	 * Tone modifier: the switch reads as a warning when it is on.
	 *
	 * @var string
	 */
	const TONE_WARNING = 'warning';

	/**
	 * Tone modifier: the switch reads as a danger when it is on.
	 *
	 * @var string
	 */
	const TONE_DANGER = 'danger';

	/**
	 * Data attribute naming which stored setting a switch writes.
	 *
	 * The only thing the browser needs in order to send a change back, so the
	 * script that wires these up never has to know their ids.
	 *
	 * @var string
	 */
	const SETTING_ATTRIBUTE = 'data-aieh-setting';

	/**
	 * Data attribute marking a switch as forced by a wp-config constant.
	 *
	 * A locked switch also carries `disabled`, but `disabled` alone is not
	 * enough for the script that wires these up: a save in flight disables and
	 * re-enables every switch it touches, and a locked one must never come back
	 * out of that cycle interactive. This attribute is what tells it which
	 * switches to leave alone.
	 *
	 * @var string
	 */
	const LOCKED_ATTRIBUTE = 'data-aieh-locked';

	/**
	 * Builds the markup for one switch.
	 *
	 * @param array<string, mixed> $args {
	 *     Switch definition.
	 *
	 *     @type string $name    Setting key the control writes; also names the input.
	 *     @type string $label   Visible label text, already translated.
	 *     @type bool   $checked Whether the switch is on.
	 *     @type string $tone    Optional. One of the TONE_* constants, for the colour it takes when on.
	 *     @type bool   $locked  Optional. Whether a wp-config constant forces this switch and its value.
	 * }
	 * @return string The switch markup.
	 */
	public static function render( array $args ) {
		$name    = isset( $args['name'] ) ? (string) $args['name'] : '';
		$label   = isset( $args['label'] ) ? (string) $args['label'] : '';
		$checked = ! empty( $args['checked'] );
		$tone    = isset( $args['tone'] ) ? (string) $args['tone'] : '';
		$locked  = ! empty( $args['locked'] );

		$input_id = self::BLOCK . '-' . $name;
		$classes  = self::BLOCK;

		if ( '' !== $tone ) {
			$classes .= ' ' . self::BLOCK . '--' . $tone;
		}

		return sprintf(
			'<div class="%1$s"><label class="%2$s__control" for="%3$s">' .
				'<input type="checkbox" role="switch" id="%3$s" class="%2$s__input" %4$s="%5$s"%6$s%8$s />' .
				'<span class="%2$s__track" aria-hidden="true"><span class="%2$s__thumb"></span></span>' .
				'<span class="%2$s__label">%7$s</span>' .
			'</label></div>',
			esc_attr( $classes ),
			esc_attr( self::BLOCK ),
			esc_attr( $input_id ),
			esc_attr( self::SETTING_ATTRIBUTE ),
			esc_attr( $name ),
			$checked ? ' checked="checked"' : '',
			esc_html( $label ),
			$locked ? sprintf(
				' disabled="disabled" %1$s="1" title="%2$s"',
				esc_attr( self::LOCKED_ATTRIBUTE ),
				esc_attr__( 'Set in wp-config.php', 'appideas-email-holinator' )
			) : ''
		);
	}
}
