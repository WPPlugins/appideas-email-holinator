<?php
/**
 * REST callback for sending a real message through the mail path, on request.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Sends one real message through wp_mail() and reports what became of it.
 *
 * Transport and narration only. Whether the message is held or logged is
 * decided by AIEH_Mail_Interceptor exactly as it is for any other message this
 * site sends — this class only calls wp_mail() and reads back what the
 * settings in force and wp_mail()'s own return value say happened. A passing
 * result here is evidence the real interception path works, not a simulation
 * of it standing in for one.
 */
class AIEH_Test_Email_Controller {

	/**
	 * Route argument: the address a test message is sent to.
	 *
	 * @var array<string, mixed>
	 */
	const TO_ARG = array(
		'type'              => 'string',
		'required'          => true,
		'sanitize_callback' => 'sanitize_email',
		'validate_callback' => 'is_email',
	);

	/**
	 * The plugin's full name, as the test email names itself.
	 *
	 * Not the site's own name: a WordPress site title is free-form text an
	 * administrator wrote for their own purposes — parentheses, punctuation,
	 * whatever they like — not copy this plugin controls, so it does not
	 * belong in this plugin's own branded copy. Matches the spelling wp.org
	 * uses for the product, and is the one string the message and its
	 * footer both read from, so the two cannot drift apart.
	 *
	 * @var string
	 */
	const PRODUCT_NAME = 'APPideas Email Holinator';

	/**
	 * Header naming the test message as HTML.
	 *
	 * Passed only to this one wp_mail() call — AIEH_Mail_Interceptor reads
	 * Content-Type per message and has no site-wide default of its own, so
	 * this cannot change how any other outbound mail on the site is sent.
	 *
	 * @var string
	 */
	const CONTENT_TYPE_HEADER = 'Content-Type: text/html; charset=UTF-8';

	/**
	 * Filename of the plugin's product mark, sized for an email body.
	 *
	 * A generated PNG, not the SVG the SPA and toolbar use elsewhere — email
	 * clients do not reliably render inline SVG, and a hosted raster is the
	 * one format every major client agrees on. Copied from the
	 * wordpress-icon-generator repo's `png/mail-holinator/icon-256x256.png`;
	 * see README-DEV.md § Icons and artwork.
	 *
	 * @var string
	 */
	const LOGO_FILE = 'assets/icons/mail-holinator-email.png';

	/**
	 * Pixel size the plugin's mark renders at, beside the heading.
	 *
	 * @var int
	 */
	const LOGO_SIZE = 36;

	/**
	 * Pixel size requested for the site icon fallback, when a site has no
	 * Customizer logo set.
	 *
	 * @var int
	 */
	const SITE_ICON_SIZE = 120;

	/**
	 * Height the site's own logo is capped at in the email, so a wide
	 * wordmark cannot dwarf the message beneath it.
	 *
	 * @var int
	 */
	const SITE_LOGO_MAX_HEIGHT = 40;

	/**
	 * Sends a real test message, and reports how it was handled.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response The transcript and the result.
	 */
	public static function create( WP_REST_Request $request ) {
		$to = (string) $request->get_param( 'to' );

		// Read once, before the send: a held message is made to report success
		// no matter what wp_mail() itself would have said, so the routing
		// decision read now — not wp_mail()'s return value — is what tells a
		// hold from a send. Recomputing AIEH_Mail_Interceptor::route() here is
		// the same recipient-aware decision the interceptor itself will reach
		// during the send that follows, not just the raw global switch: a routing
		// rule can allow or forward a message through even while Block is on,
		// and the switch alone can no longer tell that story correctly.
		$settings = AIEH_Settings::get();
		$blocking = AIEH_Settings::is_blocking( $settings );
		$logging  = AIEH_Settings::is_logging( $settings );
		$decision = AIEH_Mail_Interceptor::route( array( 'to' => $to ), $blocking );
		$holding  = AIEH_Mail_Interceptor::ACTION_HOLD === $decision['action'];

		$failure = '';
		$capture = static function ( $error ) use ( &$failure ) {
			$failure = is_wp_error( $error ) ? $error->get_error_message() : '';
		};

		add_action( 'wp_mail_failed', $capture );

		try {
			$sent = (bool) wp_mail( $to, self::subject(), self::message(), array( self::CONTENT_TYPE_HEADER ) );
		} catch ( Throwable $thrown ) {
			$sent    = false;
			$failure = $thrown->getMessage();
		} finally {
			remove_action( 'wp_mail_failed', $capture );
		}

		$result = self::result( $holding, $sent );

		return new WP_REST_Response(
			array(
				'to'     => $to,
				'steps'  => self::steps( $to, $blocking, $decision, $logging, $result ),
				'result' => $result,
				'error'  => AIEH_Mail_Log::STATUS_FAILED === $result ? $failure : '',
			),
			200
		);
	}

	/**
	 * Works out what actually became of the message.
	 *
	 * @param bool $holding Whether the message was actually held, routing decision included.
	 * @param bool $sent    What wp_mail() returned.
	 * @return string One of the AIEH_Mail_Log::STATUS_* constants.
	 */
	private static function result( $holding, $sent ) {
		if ( $holding ) {
			return AIEH_Mail_Log::STATUS_BLOCKED;
		}

		return $sent ? AIEH_Mail_Log::STATUS_SENT : AIEH_Mail_Log::STATUS_FAILED;
	}

	/**
	 * Narrates what the settings in force during the send actually did.
	 *
	 * @param string                              $to       The recipient.
	 * @param bool                                $blocking Whether the global switch was on.
	 * @param array{action: string, to: string[]} $decision The routing decision actually applied.
	 * @param bool                                $logging  Whether outbound mail was being recorded.
	 * @param string                              $result   One of the AIEH_Mail_Log::STATUS_* constants.
	 * @return string[] The transcript, in the order it happened.
	 */
	private static function steps( $to, $blocking, array $decision, $logging, $result ) {
		$steps = array();

		$steps[] = sprintf(
			/* translators: %s: recipient email address. */
			__( 'Composing a test message to %s…', 'appideas-email-holinator' ),
			$to
		);

		$steps[] = __( 'Calling wp_mail()…', 'appideas-email-holinator' );
		$steps[] = self::routing_step( $blocking, $decision );

		$steps[] = $logging
			? __( 'Log emails is on — this attempt was recorded in the mail log.', 'appideas-email-holinator' )
			: __( 'Log emails is off — this attempt was not recorded.', 'appideas-email-holinator' );

		if ( AIEH_Mail_Log::STATUS_FAILED === $result ) {
			$steps[] = __( 'wp_mail() reported that the send failed.', 'appideas-email-holinator' );
		}

		return $steps;
	}

	/**
	 * Narrates what the global switch and any routing rule, together, actually
	 * did with the message — the one line the switch alone can no longer tell
	 * correctly by itself, now that a rule can override it per recipient.
	 *
	 * Public because a resend is the same story: AIEH_Log_Controller narrates
	 * with this line rather than a second copy of it, so the two transcripts
	 * cannot drift apart (QA audit 2026-09-02 §5.2).
	 *
	 * @param bool                                $blocking Whether the global switch was on.
	 * @param array{action: string, to: string[]} $decision The routing decision actually applied.
	 * @return string The transcript line describing the outcome.
	 */
	public static function routing_step( $blocking, array $decision ) {
		if ( ! $blocking ) {
			return __( 'Block outgoing email is off — the message was handed to the mail transport configured on this site.', 'appideas-email-holinator' );
		}

		if ( AIEH_Mail_Interceptor::ACTION_FORWARD === $decision['action'] ) {
			return sprintf(
				/* translators: %s: the address a routing rule forwarded the message to instead. */
				__( 'Block outgoing email is on, but a routing rule forwarded this message to %s instead — the message was handed to the mail transport configured on this site.', 'appideas-email-holinator' ),
				$decision['to'][0]
			);
		}

		if ( AIEH_Mail_Interceptor::ACTION_ALLOW === $decision['action'] ) {
			return __( 'Block outgoing email is on, but a routing rule allowed this recipient through — the message was handed to the mail transport configured on this site.', 'appideas-email-holinator' );
		}

		return __( 'Block outgoing email is on — Holinator held the message before it could leave the site.', 'appideas-email-holinator' );
	}

	/**
	 * The subject line every test message carries.
	 *
	 * @return string The subject.
	 */
	private static function subject() {
		return __( '[Holinator] Test email', 'appideas-email-holinator' );
	}

	/**
	 * The HTML body every test message carries.
	 *
	 * Simple and self-contained on purpose: a plain card carrying the site's
	 * own logo (when it has one) on its own row, the plugin's mark beside its
	 * heading on the next, and one short paragraph explaining why the message
	 * arrived. Two marks stacked the same way read as competing logos rather
	 * than "the plugin, mentioning your site" — pairing the plugin's mark with
	 * its own heading, table-cell by table-cell rather than with flexbox
	 * (Outlook's Word rendering engine does not support it), is what keeps it
	 * reading as one lockup instead of a second logo. This is the one message
	 * this plugin authors itself, rather than intercepting someone else's, so
	 * it is where "does HTML mail render correctly here" gets answered too.
	 *
	 * @return string The message, as HTML.
	 */
	private static function message() {
		return sprintf(
			'<!doctype html><html><body style="margin:0;padding:32px 16px;background-color:#f0f0f1;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;">'
				. '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:420px;margin:0 auto;background-color:#ffffff;border:1px solid #dcdcde;border-radius:8px;">'
					. '<tr><td style="padding:32px;text-align:center;">'
						. '%1$s'
						. '<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 20px;">'
							. '<tr>'
								. '<td style="padding-right:10px;vertical-align:middle;"><img src="%2$s" width="%3$d" height="%3$d" alt="" style="display:block;" /></td>'
								. '<td style="vertical-align:middle;text-align:left;"><h1 style="margin:0;font-size:17px;color:#1d2327;">%4$s</h1></td>'
							. '</tr>'
						. '</table>'
						. '<p style="margin:0;font-size:14px;line-height:1.6;color:#3c434a;">%5$s</p>'
					. '</td></tr>'
					. '<tr><td style="padding:16px 32px;text-align:center;border-top:1px solid #f0f0f1;font-size:12px;color:#8c8f94;">%6$s</td></tr>'
				. '</table>'
			. '</body></html>',
			self::site_logo_markup(),
			esc_url( AIEH_URI . self::LOGO_FILE ),
			self::LOGO_SIZE,
			esc_html__( 'Test message from Holinator', 'appideas-email-holinator' ),
			sprintf(
				/* translators: %s: the plugin's own name, wrapped in <strong>. */
				esc_html__( 'This is a test message sent from the Tools tab on %s, to check how outbound mail is currently handled.', 'appideas-email-holinator' ),
				'<strong>' . esc_html( self::PRODUCT_NAME ) . '</strong>'
			),
			sprintf(
				/* translators: %s: the plugin's own name. */
				esc_html__( 'Sent by %s', 'appideas-email-holinator' ),
				esc_html( self::PRODUCT_NAME )
			)
		);
	}

	/**
	 * The site's own logo, sized for the test email.
	 *
	 * The Customizer's logo first, the site icon otherwise, and nothing at
	 * all — rather than a broken image — when the site has set neither.
	 *
	 * @return string An <img> element, or an empty string.
	 */
	private static function site_logo_markup() {
		$logo_id  = get_theme_mod( 'custom_logo' );
		$logo_url = $logo_id ? wp_get_attachment_image_url( $logo_id, 'medium' ) : '';

		if ( ! $logo_url ) {
			$logo_url = get_site_icon_url( self::SITE_ICON_SIZE );
		}

		if ( ! $logo_url ) {
			return '';
		}

		return sprintf(
			'<img src="%1$s" alt="" style="display:block;margin:0 auto 20px;max-height:%2$dpx;max-width:220px;height:auto;" />',
			esc_url( $logo_url ),
			self::SITE_LOGO_MAX_HEIGHT
		);
	}
}
