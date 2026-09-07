<?php
/**
 * Where Holinator meets outbound mail: the nets that hold it, and the record of it.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Holds and records outbound mail, at every point WordPress offers one.
 *
 * There is no single hook that sees every message, and the reason is that
 * `wp_mail()` is pluggable. Three shapes exist in the wild, and the two filters
 * below are hooked because neither one alone covers them:
 *
 * | Implementation                              | `wp_mail`  | `pre_wp_mail` |
 * |---------------------------------------------|------------|---------------|
 * | WordPress core                              | first      | second        |
 * | Post SMTP (replaces the pluggable function) | **second** | **first**     |
 * | Mailgun (replaces the pluggable function)   | yes        | **never**     |
 *
 * The order is as much a hazard as the set. Post SMTP fires `pre_wp_mail` from
 * its replacement and the args filter from inside the send that follows, which
 * is core's order backwards — so neither callback below may assume it is the
 * first to see a message. See decide().
 *
 * `phpmailer_init` is hooked last as a backstop: reaching it while blocking is
 * on means both filters were bypassed, and clearing the recipients there makes
 * PHPMailer refuse the message rather than deliver it. Nothing that is not one
 * of those three ever reaches this plugin — a plugin that calls PHP's `mail()`
 * directly is neither catchable nor detectable from here.
 *
 * Failing safe is the whole job. Every callback decides whether to block from
 * the stored setting alone and does its recording inside a guard, so a fault in
 * this plugin can lose a log row but can never drop a message an administrator
 * expected to be delivered, and can never fatal the request that was sending it.
 *
 * **Per-recipient routing (`aieh_route_message`, contract
 * `php.route-decision-filter`)** layers a per-message override on top of the
 * plain block/allow decision above, via route() and the ROUTE_FILTER it
 * consults: another plugin may answer that one held message should be
 * delivered after all, or delivered to a different address instead — asked
 * about the bare address, however the caller spelled the recipient. It only
 * ever narrows or overrides what would already happen while the global switch
 * is on, and only for a message with exactly one recipient — scoped that way
 * deliberately, not as an oversight: a message with more than one recipient
 * falls straight through to the plain behaviour untouched, at every call
 * site. A malformed or unusable answer from the filter resolves to a hold,
 * the same as no answer at all — the safe default for this specific filter,
 * because holding is exactly what the administrator's own global switch
 * already says, so falling back to it can never surprise anyone the switch
 * had not already warned. With nothing hooked, every held message stays held:
 * this plugin ships no answer of its own.
 *
 * Tracking a message's decision (`$in_flight_stack`) is unconditional now,
 * not gated behind the Log switch as it was before the routing filter existed:
 * on_phpmailer_init() is the one call site with no access to the original
 * recipient at all (only the already-built PHPMailer, whose recipients may
 * already be a forwarded address rather than the one any list was written
 * against), so it cannot safely recompute a decision — it can only reuse one
 * a call site with `$atts` already made. That memory has to exist whether or
 * not Log is on, or an allowed or forwarded message reaching that backstop on
 * a Log-off site would be silently cleared by a check that was never told
 * about the override. Only the database row itself stays conditional on Log.
 */
class AIEH_Mail_Interceptor {

	/**
	 * Priority the block decision is taken at: before anything else has a say.
	 *
	 * `pre_wp_mail` is where an SMTP plugin takes a message over, so a hold that
	 * ran later would be a hold that lost the race.
	 *
	 * @var int
	 */
	const BLOCK_PRIORITY = 1;

	/**
	 * Priority the message is read at: after every other filter has had its turn.
	 *
	 * The log should show what the site actually tried to send, not what the
	 * caller first asked for.
	 *
	 * @var int
	 */
	const CAPTURE_PRIORITY = PHP_INT_MAX;

	/**
	 * Name of the `wp_mail` args filter, as a send records having seen it.
	 *
	 * @var string
	 */
	const HOOK_ARGS = 'wp_mail';

	/**
	 * Name of the `pre_wp_mail` filter, as a send records having seen it.
	 *
	 * @var string
	 */
	const HOOK_PRE = 'pre_wp_mail';

	/**
	 * Name of the filter another plugin may answer to override a
	 * single-recipient message's routing while the global switch is on. See
	 * the class docblock and contract `php.route-decision-filter`.
	 *
	 * @var string
	 */
	const ROUTE_FILTER = 'aieh_route_message';

	/**
	 * Routing action: hold the message. The default, and the fail-safe fallback
	 * for anything route() cannot make sense of.
	 *
	 * @var string
	 */
	const ACTION_HOLD = 'hold';

	/**
	 * Routing action: delivered to its original recipient, despite the global
	 * switch being on.
	 *
	 * @var string
	 */
	const ACTION_ALLOW = 'allow';

	/**
	 * Routing action: delivered, but to a different recipient than the caller
	 * asked for.
	 *
	 * @var string
	 */
	const ACTION_FORWARD = 'forward';

	/**
	 * The sends this class is part way through, most recently started last.
	 *
	 * `awaiting` names the hook a stack entry's own message is still expected to
	 * fire, so the second of its two hooks to arrive recognises the message
	 * rather than logging it again — see decide(). A stack, not a
	 * single slot: a hook fired for one message can itself call wp_mail() for a
	 * second message before returning, and since PHP has no concurrency within
	 * one request, that nesting is always strictly LIFO — the inner call's own
	 * hooks run to completion before the outer call's execution resumes. A
	 * single slot let the inner message overwrite the outer one's tracking
	 * entirely, so the outer message's second hook found nothing to continue
	 * and logged a second row for the same message.
	 *
	 * `id` is `0` when nothing was written for this entry — Log was off, or the
	 * write itself failed — not when nothing is tracked at all; a missing entry
	 * is simply absent from the stack, never present with a meaningless id.
	 *
	 * `action` and `to` are the routing decision itself, kept so the second of
	 * the two filters reuses it rather than deciding again — see decide().
	 *
	 * @var array{id: int, blocked: bool, awaiting: string|null, action: string, to: string[]}[]
	 */
	private static $in_flight_stack = array();

	/**
	 * What on_pre_wp_mail() decided, for each `pre_wp_mail` run still in
	 * progress, innermost last — pushed there and popped by enforce_hold() at
	 * the far end of the same run. See enforce_hold() for why this is its own
	 * stack rather than a read of `$in_flight_stack`.
	 *
	 * @var bool[]
	 */
	private static $pre_wp_mail_verdicts = array();

	/**
	 * Reads the message, and empties its recipients when it is being held.
	 *
	 * Hooked to the `wp_mail` filter, which is the only hook a Mailgun-shaped
	 * replacement fires. Rewriting `to` is the only lever this filter offers —
	 * blunt for a plain hold (there is nothing else to say), and exact for a
	 * routed forward, where it is precisely the point: this is the
	 * one call site whose returned `to` actually reaches the send, in every
	 * implementation, regardless of hook order — see the class docblock.
	 *
	 * **A message this plugin is not acting on leaves with the recipient its
	 * caller wrote, untouched.** `route()` normalises `to` to an array for its
	 * own decision and for the log, and assigning that back unconditionally
	 * meant `wp_mail( 'someone@example.com', … )` reached every downstream
	 * consumer as `array( 'someone@example.com' )` even on a site with both
	 * switches off, where there is nothing to hold and nothing to route.
	 * Delivery survived it — WordPress accepts either shape — but rewriting the
	 * arguments of a send this plugin has decided not to touch is not this
	 * filter's business, and four `30-mail-interception` specs said so.
	 *
	 * @param array<string, mixed> $atts The wp_mail() arguments.
	 * @return array<string, mixed> The arguments, recipient routed accordingly.
	 */
	public static function on_wp_mail( $atts ) {
		if ( ! is_array( $atts ) ) {
			return $atts;
		}

		$settings = AIEH_Settings::get();
		$blocking = AIEH_Settings::is_blocking( $settings );
		$logging  = AIEH_Settings::is_logging( $settings );
		$decision = self::decide( $atts, $blocking, $logging, self::HOOK_ARGS, self::HOOK_PRE );

		if ( self::ACTION_HOLD === $decision['action'] ) {
			$atts['to'] = array();
		} elseif ( self::ACTION_FORWARD === $decision['action'] ) {
			$atts['to'] = $decision['to'];
		}

		return $atts;
	}

	/**
	 * Stops the message before it is sent, and reads it if nothing else has.
	 *
	 * Hooked to `pre_wp_mail`, the hook Post SMTP's replacement fires first and
	 * the only one it fires at all on a message it is about to hand over. A
	 * `true` return tells the caller the message was sent: a site whose password
	 * resets start reporting failures is a site an administrator has to
	 * un-break, and holding mail is not supposed to break anything.
	 *
	 * Decides once per message. When on_wp_mail() has already seen this
	 * message — core's order — its decision is reused from the tracking stack
	 * rather than made again, because `to` is by now whatever on_wp_mail()
	 * rewrote it to: for a forward, the forward address, which no forward
	 * list names. Asking the filter about that address held every forward this
	 * plugin ever made (task #63, 2026-09-02).
	 *
	 * @param null|bool            $short_circuit The value wp_mail() will return, if any.
	 * @param array<string, mixed> $atts          The wp_mail() arguments.
	 * @return null|bool True when the message is held; the value it was given otherwise.
	 */
	public static function on_pre_wp_mail( $short_circuit, $atts = array() ) {
		$settings = AIEH_Settings::get();
		$blocking = AIEH_Settings::is_blocking( $settings );
		$logging  = AIEH_Settings::is_logging( $settings );

		if ( is_array( $atts ) ) {
			$decision = self::decide( $atts, $blocking, $logging, self::HOOK_PRE, self::HOOK_ARGS );
		} else {
			// Nothing to track without arguments: the switch alone decides.
			$decision = self::route( $atts, $blocking );
		}

		$holding = self::ACTION_HOLD === $decision['action'];

		// Kept for enforce_hold(), at the far end of this same pre_wp_mail run.
		self::$pre_wp_mail_verdicts[] = $holding;

		if ( ! $holding ) {
			return $short_circuit;
		}

		// Nothing downstream runs after this, so no later hook can report on
		// the row — it is already final, and must not be reopened. Only the
		// entry this call itself just pushed or continued a moment ago, never
		// an unrelated send further down the stack.
		if ( is_array( $atts ) ) {
			array_pop( self::$in_flight_stack );
		}

		return true;
	}

	/**
	 * Has the last word on a held message. Also hooked to `pre_wp_mail`.
	 *
	 * `apply_filters` does not stop when a callback returns a value — every
	 * callback runs, and the last one to write wins. So a plugin hooked after
	 * the decision above can quietly replace the `true` that a held message
	 * reports with a failure of its own, and the site starts telling people
	 * their password reset could not be sent.
	 *
	 * Routing-aware, not just switch-aware: forcing `true` here whenever the
	 * global switch is on would silently overwrite a routed allow or forward
	 * back into a hold, defeating the whole mechanism the moment this
	 * safety net fired for one of its messages. It does not decide again,
	 * though — it reuses what on_pre_wp_mail() decided at the other end of
	 * this same `pre_wp_mail` run. Recomputing route() here used to look safe
	 * because route() is pure, but its input is not the same at both ends:
	 * under core's order `$atts` arrives here already rewritten by
	 * on_wp_mail(), so for a forward the recipient *is* the forward address,
	 * and asking the filter about that address held the message (task #63).
	 *
	 * The verdicts are a stack of their own rather than a read of
	 * `$in_flight_stack`: a held message closes its tracking entry at
	 * BLOCK_PRIORITY, and a message sent from inside another plugin's
	 * `pre_wp_mail` callback leaves a different message's entry on top by the
	 * time this runs. A push and a pop inside one filter run cannot be
	 * misattributed. Nothing else is read or written: the row was already
	 * closed at BLOCK_PRIORITY, and this must not reopen it.
	 *
	 * @param null|bool            $short_circuit The value wp_mail() will return.
	 * @param array<string, mixed> $atts          The wp_mail() arguments.
	 * @return null|bool True while the message is held; the value it was given otherwise.
	 */
	public static function enforce_hold( $short_circuit, $atts = array() ) {
		$verdict = array_pop( self::$pre_wp_mail_verdicts );

		if ( ! AIEH_Settings::is_blocking() ) {
			return $short_circuit;
		}

		if ( null === $verdict ) {
			// on_pre_wp_mail() never saw this message: nothing to reuse.
			$verdict = self::ACTION_HOLD === self::route( $atts, true )['action'];
		}

		return $verdict ? true : $short_circuit;
	}

	/**
	 * Last net: refuses the message at the mailer itself.
	 *
	 * Reaching here while a message ought to be held means the filters above
	 * were bypassed, because a held send returns from `pre_wp_mail` long before
	 * PHPMailer is built. Clearing the recipients makes `PHPMailer::preSend()`
	 * throw rather than deliver. Blanking the mailer instead would be worse
	 * than doing nothing: `postSend()` falls through to PHP's own `mail()` for
	 * a transport it does not recognise.
	 *
	 * This hook only ever sees the mailer, never the original `$atts` — by the
	 * time it fires, a forwarded message's recipient already *is* the forward
	 * address, so re-deciding anything from what is on the mailer now
	 * would be asking the wrong question of it. What it can safely do instead
	 * is trust whichever earlier call site already decided this message's fate
	 * and left it on the stack — that decision was made from the real,
	 * unmutated recipient, and is not this backstop's to second-guess. Only
	 * when nothing was tracked at all — no call site saw this message with
	 * `$atts` in hand — does it fall back to the plain global switch, which is
	 * genuinely all there is to go on at that point.
	 *
	 * @param PHPMailer\PHPMailer\PHPMailer $phpmailer The mailer, by reference.
	 * @return void
	 */
	public static function on_phpmailer_init( $phpmailer ) {
		$settings = AIEH_Settings::get();

		if ( ! AIEH_Settings::is_blocking( $settings ) ) {
			return;
		}

		$holding = true;

		if ( array() === self::$in_flight_stack ) {
			// Awaiting nothing: a message that reached here fired neither
			// filter, so there is no second sighting of it coming, and no
			// tracked decision to reuse.
			if ( AIEH_Settings::is_logging( $settings ) ) {
				$from_mailer = self::read_mailer( $phpmailer );

				self::start(
					$from_mailer,
					array(
						'action' => self::ACTION_HOLD,
						'to'     => self::recipients( isset( $from_mailer['to'] ) ? $from_mailer['to'] : array() ),
					),
					'',
					true
				);
			}
		} else {
			$in_flight = end( self::$in_flight_stack );
			$holding   = false !== $in_flight && $in_flight['blocked'];

			// A held message is finished with here: nothing further reports on
			// one that never leaves. An allowed or forwarded message is not —
			// the transport still has to say whether it arrived, and
			// wp_mail_succeeded/wp_mail_failed pop the entry when it does.
			// Popping unconditionally left on_failed() looking at an empty
			// stack, so a rejected message stayed recorded as `sent`; and with
			// a second send interleaved it left on_succeeded() popping the
			// *outer* message's entry, which brought the duplicate-row bug this
			// stack exists to prevent back through a different door.
			if ( $holding ) {
				array_pop( self::$in_flight_stack );
			}
		}

		if ( $holding && is_object( $phpmailer ) && method_exists( $phpmailer, 'clearAllRecipients' ) ) {
			$phpmailer->clearAllRecipients();
		}
	}

	/**
	 * Closes out a send that reported success. Hooked to `wp_mail_succeeded`.
	 *
	 * The row already says so — it is written the moment the message is read,
	 * because several of the transports in the table above report nothing at all
	 * when they are done. This only ends the send, so a later failure belonging
	 * to a different message cannot rewrite this one.
	 *
	 * @return void
	 */
	public static function on_succeeded() {
		array_pop( self::$in_flight_stack );
	}

	/**
	 * Records why a send failed. Hooked to `wp_mail_failed`.
	 *
	 * @param WP_Error $error The failure WordPress reported.
	 * @return void
	 */
	public static function on_failed( $error ) {
		$in_flight = array_pop( self::$in_flight_stack );

		if ( null === $in_flight || $in_flight['blocked'] || 0 === $in_flight['id'] ) {
			return;
		}

		try {
			AIEH_Mail_Log::set_status(
				$in_flight['id'],
				AIEH_Mail_Log::STATUS_FAILED,
				is_wp_error( $error ) ? $error->get_error_message() : ''
			);
		} catch ( Throwable $thrown ) {
			// A log that cannot be written is a log entry lost, and nothing more:
			// the message itself has already been dealt with either way.
			return;
		}
	}

	/**
	 * Decides what should happen to a message: held, allowed through despite
	 * the global switch, or redirected to a different address — and what
	 * recipient that decision produces.
	 *
	 * The routing filter only ever narrows or overrides what the global switch
	 * would already do. It is never consulted unless blocking is on, and never
	 * for a message with more than one recipient (scoped with the human
	 * 2026-08-05: a multi-recipient message falls back to the plain
	 * global-block behaviour, untouched, rather than being split). Both
	 * preconditions are enforced here, never left to whatever answers the
	 * filter, so a careless callback can never turn an off switch into a hold
	 * or split a message this class was never designed to split.
	 *
	 * The filter is asked about the bare address, however the caller spelled
	 * the recipient — `Name <addr>` is what `wp_mail()` accepts and splits
	 * before delivery, and a callback that resolves the address to a user
	 * would find nobody behind the spelled form (QA audit 2026-09-02 §5.1).
	 * Only the question is normalised: `to` and the log keep the spelling.
	 *
	 * A malformed answer, or a 'forward' with no usable address, resolves to
	 * 'hold' — see the class docblock for why that is the safe default for
	 * this specific filter rather than a generic caution.
	 *
	 * Public, not just for decide(): a pure function of its arguments with no
	 * side effects, so anything that needs to narrate what would actually
	 * happen to a message — AIEH_Test_Email_Controller is the one caller
	 * today — can ask this directly instead of assuming the global switch
	 * alone decides. On the mail path itself it runs once per message; see
	 * decide() for why the second filter to fire must not call it again.
	 *
	 * @param mixed $atts     The wp_mail() arguments, or anything a caller
	 *                        that has not validated them yet might hand over.
	 * @param bool  $blocking Whether the global switch is on.
	 * @return array{action: string, to: string[]} The decision, and the
	 *                        recipient(s) it produces — the original list for
	 *                        'hold'/'allow', or the forward address for
	 *                        'forward'.
	 */
	public static function route( $atts, $blocking ) {
		$to = self::recipients( is_array( $atts ) && isset( $atts['to'] ) ? $atts['to'] : array() );

		if ( ! $blocking || 1 !== count( $to ) ) {
			return array(
				'action' => $blocking ? self::ACTION_HOLD : self::ACTION_ALLOW,
				'to'     => $to,
			);
		}

		// Literal, not self::ROUTE_FILTER: PHPCS's hook-prefix sniff cannot
		// resolve a class constant's value statically, and would flag a
		// dynamic hook name here even though the actual value is prefixed
		// correctly — the same reason the two WordPress-core hook names
		// below are also literals rather than constants.
		$answer = apply_filters(
			'aieh_route_message',
			array(
				'action'     => self::ACTION_HOLD,
				'forward_to' => '',
			),
			self::address( $to[0] )
		);

		$action = is_array( $answer ) && isset( $answer['action'] ) ? $answer['action'] : self::ACTION_HOLD;

		if ( self::ACTION_FORWARD === $action ) {
			$forward_to = sanitize_email(
				is_array( $answer ) && isset( $answer['forward_to'] ) ? (string) $answer['forward_to'] : ''
			);

			if ( '' === $forward_to ) {
				// A forward with nowhere to go holds instead: the
				// administrator's rule explicitly said not to deliver this
				// to its original recipient, so silently falling back to
				// that recipient on a broken configuration would be the one
				// outcome the rule least intended.
				return array(
					'action' => self::ACTION_HOLD,
					'to'     => $to,
				);
			}

			return array(
				'action' => self::ACTION_FORWARD,
				'to'     => array( $forward_to ),
			);
		}

		if ( self::ACTION_ALLOW === $action ) {
			return array(
				'action' => self::ACTION_ALLOW,
				'to'     => $to,
			);
		}

		return array(
			'action' => self::ACTION_HOLD,
			'to'     => $to,
		);
	}

	/**
	 * Writes the row for a message about to be dealt with, and always returns
	 * something to track it by — whether or not a row was actually written.
	 *
	 * The database write is the only part conditional on `$logging`; the
	 * returned tracking entry is not, because on_phpmailer_init() needs to
	 * find an already-made routing decision on the stack regardless of
	 * whether Log happens to be on. `id` is `0` when nothing was written —
	 * Log was off, or AIEH_Mail_Log::insert() failed — and callers reading a
	 * stack entry later must treat `0` as "no row to touch", never as a real id.
	 *
	 * @param array<string, mixed>                $atts     The wp_mail() arguments, `to` already reflecting the decision.
	 * @param array{action: string, to: string[]} $decision What route() decided for the message.
	 * @param string                              $awaiting The other hook this same message may still fire.
	 * @param bool                                $logging  Whether to also write a log row.
	 * @return array{id: int, blocked: bool, awaiting: string|null, action: string, to: string[]} The send in progress.
	 */
	private static function start( array $atts, array $decision, $awaiting, $logging ) {
		$id      = 0;
		$blocked = self::ACTION_HOLD === $decision['action'];

		if ( $logging ) {
			try {
				$id = AIEH_Mail_Log::insert(
					self::read( $atts ),
					$blocked ? AIEH_Mail_Log::STATUS_BLOCKED : AIEH_Mail_Log::STATUS_SENT
				);
			} catch ( Throwable $thrown ) {
				$id = 0;
			}
		}

		return array(
			'id'       => $id,
			'blocked'  => $blocked,
			'awaiting' => (string) $awaiting,
			'action'   => $decision['action'],
			'to'       => $decision['to'],
		);
	}

	/**
	 * Decides a message's fate once, at whichever of the two filters sees it
	 * first, and hands that same decision to the other.
	 *
	 * One message can fire both filters, one, or the other, and **the order is
	 * not fixed**. Core fires `wp_mail` and then `pre_wp_mail`. Post SMTP fires
	 * `pre_wp_mail` from its replacement and then `wp_mail` from inside the send
	 * that follows — the same two hooks the other way round. So neither one can
	 * assume it is first; each says which hook it is and which it expects, and
	 * whichever arrives second recognises the message rather than logging it
	 * twice.
	 *
	 * Found on a live site running Post SMTP, where one message became two rows.
	 *
	 * Reusing the decision, not just the row, is what makes a forward deliver.
	 * The second filter to fire sees `to` as the first one left it — under
	 * core's order, pre_wp_mail receives the forward address on_wp_mail() wrote
	 * — and route() asked about that address gets a hold back, because a
	 * forward address is on nobody's forward list. That held every forward
	 * this plugin ever made, silently, with a `sent` row (task #63).
	 *
	 * Only ever looks at the top of the stack. A hook belonging to a message
	 * further down — one an interleaved, still-unfinished wp_mail() call pushed
	 * this message on top of — cannot be what this call is continuing, because
	 * that outer message's own second hook has not fired yet; the top is always
	 * either this message's own earlier half or nothing of this message's at all.
	 *
	 * Always pushes something when it starts rather than continues — unlike
	 * the row itself, tracking a message's decision is not conditional on
	 * `$logging`; see start().
	 *
	 * @param array<string, mixed> $atts     The wp_mail() arguments as this hook received them.
	 * @param bool                 $blocking Whether the global switch is on.
	 * @param bool                 $logging  Whether to also write a log row.
	 * @param string               $hook     The hook firing now.
	 * @param string               $awaiting The hook this message may still fire.
	 * @return array{action: string, to: string[]} The decision, made now or reused.
	 */
	private static function decide( array $atts, $blocking, $logging, $hook, $awaiting ) {
		$top = end( self::$in_flight_stack );

		if ( false !== $top && $hook === $top['awaiting'] ) {
			self::$in_flight_stack[ array_key_last( self::$in_flight_stack ) ]['awaiting'] = null;

			return array(
				'action' => $top['action'],
				'to'     => $top['to'],
			);
		}

		$decision = self::route( $atts, $blocking );

		$atts_for_log       = $atts;
		$atts_for_log['to'] = $decision['to'];

		self::$in_flight_stack[] = self::start( $atts_for_log, $decision, $awaiting, $logging );

		return $decision;
	}

	/**
	 * Turns wp_mail() arguments into the message the log stores.
	 *
	 * @param array<string, mixed> $atts The wp_mail() arguments.
	 * @return array<string, mixed> The message, as AIEH_Mail_Log::fields() names it.
	 */
	private static function read( array $atts ) {
		$headers      = self::header_lines( isset( $atts['headers'] ) ? $atts['headers'] : array() );
		$message      = isset( $atts['message'] ) ? (string) $atts['message'] : '';
		$content_type = self::content_type( $headers );

		if ( 0 === strpos( $content_type, 'multipart/' ) ) {
			list( $message, $content_type ) = self::flatten_multipart( $message, $content_type );

			// Only when flattening actually reduced the message to one part:
			// the unreadable-envelope fallback below returns the original,
			// still-multipart $content_type with the raw body untouched, and
			// that body's own boundary markers still match the original
			// Content-Type header — rewriting it there would break the two
			// apart instead of keeping them in agreement.
			if ( 0 !== strpos( $content_type, 'multipart/' ) ) {
				$headers = self::retype( $headers, $content_type );
			}
		}

		return array(
			'to'           => self::recipients( isset( $atts['to'] ) ? $atts['to'] : array() ),
			'from_email'   => self::from_email( $headers ),
			'subject'      => isset( $atts['subject'] ) ? (string) $atts['subject'] : '',
			'message'      => $message,
			'headers'      => $headers,
			'attachments'  => self::attachments( isset( $atts['attachments'] ) ? $atts['attachments'] : array() ),
			'content_type' => $content_type,
		);
	}

	/**
	 * Reduces a multipart body to the one part worth keeping.
	 *
	 * The log shows a message the way it was going to render, and nobody
	 * reading it wants the envelope — the same reason a mail client renders
	 * one part of a multipart/alternative message rather than showing its
	 * source. HTML wins when both are present.
	 *
	 * Found live: Post SMTP's own "Send a test email" tool calls wp_mail()
	 * with `$message` already reduced to Content-Type-headed sections rather
	 * than a single body — no `boundary` string in sight, despite declaring
	 * `Content-Type: multipart/alternative` in the headers it sends alongside
	 * it. multipart_part() reads that shape, and a standard boundary-delimited
	 * multipart body as well: either way, everything after a part's own
	 * headers up to the next `Content-Type:` line (or the end of the string)
	 * is that part's content, trailing boundary marker trimmed off.
	 *
	 * @param string $message      The raw, unparsed message body.
	 * @param string $content_type The declared multipart type.
	 * @return array{0: string, 1: string} The message to store, and the content type it is now.
	 */
	private static function flatten_multipart( $message, $content_type ) {
		$html = self::multipart_part( $message, 'text/html' );

		if ( '' !== $html ) {
			return array( $html, 'text/html' );
		}

		$text = self::multipart_part( $message, 'text/plain' );

		if ( '' !== $text ) {
			return array( $text, 'text/plain' );
		}

		// Neither part was recognisable — the raw envelope is still more
		// useful on screen than an empty message would be.
		return array( $message, $content_type );
	}

	/**
	 * Pulls one part's decoded body out of a multipart message.
	 *
	 * @param string $body      The full, unparsed message.
	 * @param string $want_type The MIME type to find, lowercased ('text/html' or 'text/plain').
	 * @return string The part's body, decoded, or '' when no such part is found.
	 */
	private static function multipart_part( $body, $want_type ) {
		$found = preg_match_all(
			'/^Content-Type:\s*([a-z0-9.+\/-]+)[^\r\n]*\r?\n((?:[^\r\n]+\r?\n)*)\r?\n(.*?)(?=^Content-Type:|\z)/ims',
			$body,
			$sections,
			PREG_SET_ORDER
		);

		if ( ! $found ) {
			return '';
		}

		foreach ( $sections as $section ) {
			if ( strtolower( trim( $section[1] ) ) !== $want_type ) {
				continue;
			}

			// A boundary-delimited part carries its closing `--boundary--`
			// line into this capture, since nothing after it starts with
			// `Content-Type:` for the pattern above to stop at. `+`, not a
			// single match: a part nested inside another multipart (a
			// multipart/alternative wrapped in a multipart/mixed, the shape
			// a real HTML+plain message with an attachment takes) carries
			// its own inner boundary's close *and* the outer boundary's next
			// marker back to back, and both are trailing noise, not content.
			$part = preg_replace( '/(?:\r?\n--\S+-{0,2}\s*)+\z/', '', rtrim( $section[3] ) );

			if ( preg_match( '/^Content-Transfer-Encoding:\s*quoted-printable/mi', $section[2] ) ) {
				$part = quoted_printable_decode( $part );
			}

			return trim( $part );
		}

		return '';
	}

	/**
	 * Rewrites a header list's Content-Type line to match a message that is
	 * no longer multipart.
	 *
	 * A resend hands the stored headers straight back to wp_mail() alongside
	 * the stored message — see AIEH_Log_Controller::resend(). Leaving the
	 * original `multipart/alternative; boundary=…` header in place after the
	 * body had already been reduced to one part left the two disagreeing:
	 * nothing in the resent message matched that boundary any more, and Post
	 * SMTP's SendGrid integration read the declared type, found no parts to
	 * split the body into, and rejected the send outright rather than
	 * delivering it. Found live on a resend that failed with SendGrid's
	 * "content parameter is required" error while the original send had
	 * succeeded.
	 *
	 * @param string[] $headers      One header per entry.
	 * @param string   $content_type The type the message now is.
	 * @return string[] The headers, with Content-Type replaced.
	 */
	private static function retype( array $headers, $content_type ) {
		$headers = array_values(
			array_filter(
				$headers,
				static function ( $header ) {
					$parts = explode( ':', $header, 2 );

					return ! ( 2 === count( $parts ) && 'content-type' === strtolower( trim( $parts[0] ) ) );
				}
			)
		);

		$headers[] = 'Content-Type: ' . $content_type . '; charset=UTF-8';

		return $headers;
	}

	/**
	 * Turns a built PHPMailer into the message the log stores.
	 *
	 * Only the backstop uses this, and only when a message arrived without ever
	 * passing a filter — so the mailer is the only description of it there is.
	 *
	 * @param PHPMailer\PHPMailer\PHPMailer $phpmailer The mailer.
	 * @return array<string, mixed> The message, as AIEH_Mail_Log::fields() names it.
	 */
	private static function read_mailer( $phpmailer ) {
		if ( ! is_object( $phpmailer ) || ! method_exists( $phpmailer, 'getToAddresses' ) ) {
			return array();
		}

		$to = array();

		foreach ( $phpmailer->getToAddresses() as $address ) {
			$to[] = isset( $address[0] ) ? (string) $address[0] : '';
		}

		return array(
			'to'           => $to,
			'from_email'   => (string) $phpmailer->From,
			'subject'      => (string) $phpmailer->Subject,
			'message'      => (string) $phpmailer->Body,
			'content_type' => (string) $phpmailer->ContentType,
		);
	}

	/**
	 * Normalises the recipient list to an array of addresses.
	 *
	 * The naive `explode( ',', … )` is deliberate, not a shortcut: it is the
	 * exact line `wp_mail()` itself runs on a non-array `$to` in
	 * wp-includes/pluggable.php, so a single recipient whose display name
	 * contains a comma (`"Doe, John <john@example.com>"`) is already split
	 * into two bogus addresses by WordPress core before this plugin ever sees
	 * it — on every site, with or without this plugin installed. Parsing it
	 * more cleverly here would make the log disagree with what the site
	 * actually tried to send, which is worse than reproducing the quirk. The
	 * same split is what route() uses to decide whether a message has exactly
	 * one recipient — so a display name with a comma in it also reads as two
	 * recipients there, and falls outside the routing filter's scope for the
	 * same reason it already reads as two rows here.
	 *
	 * @param string|string[] $to Recipients, as wp_mail() accepts them.
	 * @return string[] One address per entry.
	 */
	private static function recipients( $to ) {
		if ( ! is_array( $to ) ) {
			$to = explode( ',', (string) $to );
		}

		return array_values( array_filter( array_map( 'trim', array_map( 'strval', $to ) ), 'strlen' ) );
	}

	/**
	 * The address inside one recipient, however the caller spelled it.
	 *
	 * `wp_mail()` accepts `Name <addr>` and splits it with exactly this
	 * expression before handing the address to PHPMailer
	 * (wp-includes/pluggable.php), so a callback asked about "the recipient"
	 * is asked about what core will actually deliver to. Nothing else reads
	 * this: the log and the `to` a message leaves with keep the spelling.
	 *
	 * @param string $recipient One recipient, as wp_mail() received it.
	 * @return string The bare address.
	 */
	private static function address( $recipient ) {
		if ( preg_match( '/(.*)<(.+)>/', $recipient, $matches ) ) {
			return trim( $matches[2] );
		}

		return trim( $recipient );
	}

	/**
	 * Normalises attachment paths to a flat list.
	 *
	 * A map of filename to path is as valid an argument to wp_mail() as a plain
	 * list, and the path is what identifies the file either way.
	 *
	 * @param string|string[] $attachments Attachments, as wp_mail() accepts them.
	 * @return string[] One path per entry.
	 */
	private static function attachments( $attachments ) {
		if ( ! is_array( $attachments ) ) {
			$attachments = '' === trim( (string) $attachments ) ? array() : array( (string) $attachments );
		}

		return array_values( array_map( 'strval', $attachments ) );
	}

	/**
	 * Normalises headers to one line per entry.
	 *
	 * @param string|string[] $headers Headers, as wp_mail() accepts them.
	 * @return string[] One header per entry.
	 */
	private static function header_lines( $headers ) {
		if ( ! is_array( $headers ) ) {
			$headers = explode( "\n", str_replace( "\r\n", "\n", (string) $headers ) );
		}

		return array_values( array_filter( array_map( 'trim', array_map( 'strval', $headers ) ), 'strlen' ) );
	}

	/**
	 * Reads one header's value out of a header list.
	 *
	 * @param string[] $headers One header per entry.
	 * @param string   $name    Header name, case-insensitive.
	 * @return string The value, or an empty string when the header is absent.
	 */
	private static function header( array $headers, $name ) {
		foreach ( $headers as $header ) {
			$parts = explode( ':', $header, 2 );

			if ( 2 === count( $parts ) && strtolower( trim( $parts[0] ) ) === strtolower( $name ) ) {
				return trim( $parts[1] );
			}
		}

		return '';
	}

	/**
	 * Works out what this message will be sent as.
	 *
	 * The same two steps core takes, and in the same order: an explicit header
	 * wins, and `wp_mail_content_type` decides otherwise. Asking the filter is
	 * what makes an HTML mailer's messages render as HTML in the log rather than
	 * as a page of markup.
	 *
	 * @param string[] $headers One header per entry.
	 * @return string The content type, lowercased.
	 */
	private static function content_type( array $headers ) {
		$declared = self::header( $headers, 'Content-Type' );

		if ( '' !== $declared ) {
			$parts = explode( ';', $declared );

			return strtolower( trim( $parts[0] ) );
		}

		return strtolower( trim( (string) apply_filters( 'wp_mail_content_type', 'text/plain' ) ) );
	}

	/**
	 * Works out who this message will appear to be from.
	 *
	 * Core's own default, reproduced rather than reached for, because core only
	 * computes it much later — inside the send this plugin may have already
	 * stopped.
	 *
	 * @param string[] $headers One header per entry.
	 * @return string The sending address.
	 */
	private static function from_email( array $headers ) {
		$declared = self::header( $headers, 'From' );

		if ( '' !== $declared ) {
			return $declared;
		}

		$sitename   = wp_parse_url( network_home_url(), PHP_URL_HOST );
		$from_email = 'wordpress@';

		if ( null !== $sitename ) {
			if ( 'www.' === substr( $sitename, 0, 4 ) ) {
				$sitename = substr( $sitename, 4 );
			}

			$from_email .= $sitename;
		}

		return (string) apply_filters( 'wp_mail_from', $from_email );
	}
}
