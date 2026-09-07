<?php
/**
 * REST callbacks for the mail log.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Reads and deletes logged messages over REST.
 *
 * Transport only: the table, the cap, and what a stored message is made of all
 * belong to AIEH_Mail_Log. This class turns a request into a call and a stored
 * row into a response body.
 */
class AIEH_Log_Controller {

	/**
	 * Rows per page when the request does not ask for a number.
	 *
	 * @var int
	 */
	const DEFAULT_PER_PAGE = 25;

	/**
	 * The largest page this route will build.
	 *
	 * @var int
	 */
	const MAX_PER_PAGE = 100;

	/**
	 * Route argument: which page of the log to read.
	 *
	 * @var array<string, mixed>
	 */
	const PAGE_ARG = array(
		'type'              => 'integer',
		'default'           => 1,
		'minimum'           => 1,
		'sanitize_callback' => 'absint',
	);

	/**
	 * Route argument: how many rows that page holds.
	 *
	 * @var array<string, mixed>
	 */
	const PER_PAGE_ARG = array(
		'type'              => 'integer',
		'default'           => self::DEFAULT_PER_PAGE,
		'minimum'           => 1,
		'maximum'           => self::MAX_PER_PAGE,
		'sanitize_callback' => 'absint',
	);

	/**
	 * Route argument: which stored message a request is about.
	 *
	 * @var array<string, mixed>
	 */
	const ID_ARG = array(
		'type'              => 'integer',
		'required'          => true,
		'minimum'           => 1,
		'sanitize_callback' => 'absint',
	);

	/**
	 * Route argument: text to filter the log by.
	 *
	 * @var array<string, mixed>
	 */
	const SEARCH_ARG = array(
		'type'              => 'string',
		'default'           => '',
		'sanitize_callback' => 'sanitize_text_field',
	);

	/**
	 * Route argument: which column to sort the log by.
	 *
	 * @var array<string, mixed>
	 */
	const ORDERBY_ARG = array(
		'type'              => 'string',
		'default'           => 'date',
		'sanitize_callback' => 'sanitize_key',
	);

	/**
	 * Route argument: which direction to sort in.
	 *
	 * @var array<string, mixed>
	 */
	const ORDER_ARG = array(
		'type'              => 'string',
		'default'           => 'desc',
		'sanitize_callback' => 'sanitize_key',
	);

	/**
	 * Returns one page of the log, newest first.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response The page, and where it sits in the log.
	 */
	public static function index( WP_REST_Request $request ) {
		$page = AIEH_Mail_Log::paginate(
			self::at_least( 1, $request->get_param( 'page' ), 1 ),
			min( self::MAX_PER_PAGE, self::at_least( 1, $request->get_param( 'per_page' ), self::DEFAULT_PER_PAGE ) ),
			(string) $request->get_param( 'search' ),
			(string) $request->get_param( 'orderby' ),
			(string) $request->get_param( 'order' )
		);

		return new WP_REST_Response(
			array(
				'items' => array_map( array( __CLASS__, 'summary' ), $page['items'] ),
				'total' => $page['total'],
				'pages' => $page['pages'],
				'page'  => $page['page'],
			),
			200
		);
	}

	/**
	 * Returns every matching message as a list entry — no paging. Built for
	 * CSV export, where the point is to carry off everything that matches
	 * rather than one screen's worth of it.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response The matching messages.
	 */
	public static function export( WP_REST_Request $request ) {
		$rows = AIEH_Mail_Log::search_all(
			(string) $request->get_param( 'search' ),
			(string) $request->get_param( 'orderby' ),
			(string) $request->get_param( 'order' )
		);

		return new WP_REST_Response(
			array( 'items' => array_map( array( __CLASS__, 'summary' ), $rows ) ),
			200
		);
	}

	/**
	 * Returns one stored message, body and all.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response|WP_Error The message, or a 404.
	 */
	public static function show( WP_REST_Request $request ) {
		$row = AIEH_Mail_Log::find( (int) $request->get_param( 'id' ) );

		if ( null === $row ) {
			return self::not_found();
		}

		return new WP_REST_Response( self::message( $row ), 200 );
	}

	/**
	 * Deletes one stored message.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response|WP_Error What was deleted, or a 404.
	 */
	public static function destroy( WP_REST_Request $request ) {
		$id = (int) $request->get_param( 'id' );

		if ( null === AIEH_Mail_Log::find( $id ) ) {
			return self::not_found();
		}

		return new WP_REST_Response(
			array(
				'deleted' => AIEH_Mail_Log::delete( $id ),
				'id'      => $id,
			),
			200
		);
	}

	/**
	 * Sends a stored message again, exactly as it was stored, and reports how
	 * it was handled.
	 *
	 * The same shape as AIEH_Test_Email_Controller::create(): read the two
	 * switches once before the send, call wp_mail() with what was stored, and
	 * narrate what the settings in force actually did. A resend is a real send
	 * — it is handed to AIEH_Mail_Interceptor exactly as any other message this
	 * site sends is, so it is written to the log as a new row (if logging is
	 * on) rather than rewriting the row being resent.
	 *
	 * @param WP_REST_Request $request The REST request.
	 * @return WP_REST_Response|WP_Error The transcript and the result, or a 404.
	 */
	public static function resend( WP_REST_Request $request ) {
		$id  = (int) $request->get_param( 'id' );
		$row = AIEH_Mail_Log::find( $id );

		if ( null === $row ) {
			return self::not_found();
		}

		$to          = self::decode( isset( $row['recipients'] ) ? $row['recipients'] : '' );
		$subject     = isset( $row['subject'] ) ? (string) $row['subject'] : '';
		$message     = isset( $row['message'] ) ? (string) $row['message'] : '';
		$headers     = self::decode( isset( $row['headers'] ) ? $row['headers'] : '' );
		$stored      = self::decode( isset( $row['attachments'] ) ? $row['attachments'] : '' );
		$attachments = array_values( array_filter( $stored, 'file_exists' ) );
		$missing     = count( $stored ) - count( $attachments );

		// Read once, before the send: a held message is made to report success
		// no matter what wp_mail() itself would have said, so the decision read
		// now is what tells a hold — wp_mail()'s return value only tells sent
		// from failed apart. The decision, not the switch alone: a routing rule
		// can allow or forward this recipient while Block is on, and the send
		// below goes through the interceptor that honours it (QA audit
		// 2026-09-02 §5.2).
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
			$sent = (bool) wp_mail( $to, $subject, $message, $headers, $attachments );
		} catch ( Throwable $thrown ) {
			$sent    = false;
			$failure = $thrown->getMessage();
		} finally {
			remove_action( 'wp_mail_failed', $capture );
		}

		$result = self::resend_result( $holding, $sent );

		return new WP_REST_Response(
			array(
				'id'     => $id,
				'to'     => $to,
				'steps'  => self::resend_steps( $to, $blocking, $decision, $logging, $missing, $result ),
				'result' => $result,
				'error'  => AIEH_Mail_Log::STATUS_FAILED === $result ? $failure : '',
			),
			200
		);
	}

	/**
	 * Reads a request parameter as a number, falling back when it is not one.
	 *
	 * The route's `args` already declare a default and a minimum, and this is
	 * the belt for a caller that reaches these methods some other way.
	 *
	 * @param int   $floor    The smallest acceptable value.
	 * @param mixed $given    What the request carried.
	 * @param int   $fallback The value to use when the request carried nothing usable.
	 * @return int The number to work with.
	 */
	private static function at_least( $floor, $given, $fallback ) {
		$given = (int) $given;

		return $given < $floor ? (int) $fallback : $given;
	}

	/**
	 * The refusal a request for a message that is not there gets.
	 *
	 * @return WP_Error A 404.
	 */
	private static function not_found() {
		return new WP_Error(
			'aieh_message_not_found',
			__( 'That message is no longer in the log.', 'appideas-email-holinator' ),
			array( 'status' => 404 )
		);
	}

	/**
	 * Works out what actually became of a resent message.
	 *
	 * @param bool $holding Whether the message was held — the routing decision, not the switch alone.
	 * @param bool $sent    What wp_mail() returned.
	 * @return string One of the AIEH_Mail_Log::STATUS_* constants.
	 */
	private static function resend_result( $holding, $sent ) {
		if ( $holding ) {
			return AIEH_Mail_Log::STATUS_BLOCKED;
		}

		return $sent ? AIEH_Mail_Log::STATUS_SENT : AIEH_Mail_Log::STATUS_FAILED;
	}

	/**
	 * Narrates what the settings in force during a resend actually did.
	 *
	 * @param string[]                            $to       The recipients.
	 * @param bool                                $blocking Whether the global switch was on.
	 * @param array{action: string, to: string[]} $decision The routing decision actually applied.
	 * @param bool                                $logging  Whether outbound mail was being recorded.
	 * @param int                                 $missing  How many of the original attachments no longer exist on disk.
	 * @param string                              $result   One of the AIEH_Mail_Log::STATUS_* constants.
	 * @return string[] The transcript, in the order it happened.
	 */
	private static function resend_steps( array $to, $blocking, array $decision, $logging, $missing, $result ) {
		$steps = array();

		$steps[] = sprintf(
			/* translators: %s: recipient email address(es), comma-separated. */
			__( 'Resending to %s…', 'appideas-email-holinator' ),
			implode( ', ', $to )
		);

		$steps[] = __( 'Calling wp_mail() with the stored message…', 'appideas-email-holinator' );

		if ( 0 < $missing ) {
			$steps[] = sprintf(
				/* translators: %d: number of attachments no longer found on disk. */
				_n(
					'%d attachment could not be found on the server and was not resent.',
					'%d attachments could not be found on the server and were not resent.',
					$missing,
					'appideas-email-holinator'
				),
				$missing
			);
		}

		// The same line the test-email transcript uses, so the two cannot drift.
		$steps[] = AIEH_Test_Email_Controller::routing_step( $blocking, $decision );

		$steps[] = $logging
			? __( 'Log emails is on — this attempt was recorded in the mail log.', 'appideas-email-holinator' )
			: __( 'Log emails is off — this attempt was not recorded.', 'appideas-email-holinator' );

		if ( AIEH_Mail_Log::STATUS_FAILED === $result ) {
			$steps[] = __( 'wp_mail() reported that the send failed.', 'appideas-email-holinator' );
		}

		return $steps;
	}

	/**
	 * Shapes one stored row into the list's view of it.
	 *
	 * @param array<string, mixed> $row A row from the log table.
	 * @return array<string, mixed> The response body for one list entry.
	 */
	private static function summary( array $row ) {
		$attachments = self::decode( isset( $row['attachments'] ) ? $row['attachments'] : '' );

		return array(
			'id'           => isset( $row['id'] ) ? (int) $row['id'] : 0,
			'date_gmt'     => self::date_gmt( $row ),
			'date_display' => self::date_display( $row ),
			'status'       => isset( $row['status'] ) ? (string) $row['status'] : '',
			'recipients'   => self::decode( isset( $row['recipients'] ) ? $row['recipients'] : '' ),
			'from_email'   => isset( $row['from_email'] ) ? (string) $row['from_email'] : '',
			'subject'      => isset( $row['subject'] ) ? (string) $row['subject'] : '',
			'content_type' => isset( $row['content_type'] ) ? (string) $row['content_type'] : '',
			// Basenames, not paths: the screen wants the file's name, and the
			// server's directory layout is nobody's business but the server's.
			'attachments'  => array_map( 'wp_basename', $attachments ),
			'error'        => isset( $row['error'] ) ? (string) $row['error'] : '',
		);
	}

	/**
	 * Shapes one stored row into the full message.
	 *
	 * @param array<string, mixed> $row A row from the log table.
	 * @return array<string, mixed> The response body for one message.
	 */
	private static function message( array $row ) {
		return array_merge(
			self::summary( $row ),
			array(
				'message' => isset( $row['message'] ) ? (string) $row['message'] : '',
				'headers' => self::decode( isset( $row['headers'] ) ? $row['headers'] : '' ),
			)
		);
	}

	/**
	 * Reads one of the log's JSON columns back into a list.
	 *
	 * @param string $stored The stored JSON.
	 * @return string[] The decoded list, empty when the column holds anything else.
	 */
	private static function decode( $stored ) {
		$decoded = json_decode( (string) $stored, true );

		return is_array( $decoded ) ? array_values( array_map( 'strval', $decoded ) ) : array();
	}

	/**
	 * The moment a message was logged, as an unambiguous UTC timestamp.
	 *
	 * The offset is spelled out rather than left off: a bare `Y-m-d\TH:i:s` is
	 * read as local time by every browser that parses it.
	 *
	 * @param array<string, mixed> $row A row from the log table.
	 * @return string An RFC3339 timestamp, or an empty string.
	 */
	private static function date_gmt( array $row ) {
		$stamp = self::timestamp( $row );

		return 0 === $stamp ? '' : gmdate( 'c', $stamp );
	}

	/**
	 * The same moment, written the way this site writes dates.
	 *
	 * Formatted on the server because the server is the only party that knows
	 * the site's timezone, date format, and locale.
	 *
	 * @param array<string, mixed> $row A row from the log table.
	 * @return string A formatted local date, or an empty string.
	 */
	private static function date_display( array $row ) {
		$stamp = self::timestamp( $row );

		if ( 0 === $stamp ) {
			return '';
		}

		return (string) wp_date(
			get_option( 'date_format' ) . ' ' . get_option( 'time_format' ),
			$stamp
		);
	}

	/**
	 * Reads a row's stored GMT datetime as a Unix timestamp.
	 *
	 * @param array<string, mixed> $row A row from the log table.
	 * @return int The timestamp, or 0 when the column is unreadable.
	 */
	private static function timestamp( array $row ) {
		if ( empty( $row['created_at'] ) ) {
			return 0;
		}

		$stamp = strtotime( $row['created_at'] . ' UTC' );

		return false === $stamp ? 0 : (int) $stamp;
	}
}
