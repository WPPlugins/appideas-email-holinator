<?php
/**
 * The record of the mail this site tried to send.
 *
 * @package appideas-email-holinator
 * @since   0.1.0
 */

defined( 'ABSPATH' ) || exit;

/**
 * Owns the log table: its schema, its rows, and the cap that bounds it.
 *
 * A table of its own rather than posts or options. The log is a list an
 * administrator pages through and deletes single rows from, a message body is
 * far larger than an option should carry, and a hard row cap is the only shape
 * that stops a switch nobody remembered to turn off from filling a database.
 *
 * Nothing here decides *whether* to log, and nothing here knows what a
 * WordPress mail argument looks like — it is handed a message and stores it.
 */
class AIEH_Mail_Log {

	/**
	 * Table name, without the site's table prefix.
	 *
	 * @var string
	 */
	const TABLE = 'aieh_mail_log';

	/**
	 * Option holding the schema version the table was last built at.
	 *
	 * @var string
	 */
	const DB_VERSION_OPTION = 'aieh_db_version';

	/**
	 * The schema version this code expects.
	 *
	 * Bump it in the same change as any column change, and dbDelta reconciles
	 * the table on the next request rather than on the next activation.
	 *
	 * @var string
	 */
	const DB_VERSION = '1';

	/**
	 * The most rows the log ever holds; older ones are dropped as new ones land.
	 *
	 * An unbounded log on a busy site is a liability rather than a feature: the
	 * switch that fills it is one an administrator can leave on and forget.
	 *
	 * @var int
	 */
	const MAX_ROWS = 1000;

	/**
	 * Status: Holinator stopped the message, and it never left the site.
	 *
	 * @var string
	 */
	const STATUS_BLOCKED = 'blocked';

	/**
	 * Status: the message was handed to whatever this site sends mail with.
	 *
	 * Not a delivery receipt, and deliberately not named like one — WordPress
	 * itself knows no more than this.
	 *
	 * @var string
	 */
	const STATUS_SENT = 'sent';

	/**
	 * Status: the send was attempted and reported an error.
	 *
	 * @var string
	 */
	const STATUS_FAILED = 'failed';

	/**
	 * Sort keys the list and export routes accept, mapped to the real column
	 * behind each one — the only way a request-supplied sort ever reaches SQL.
	 *
	 * @var array<string, string>
	 */
	const ORDERBY_COLUMNS = array(
		'date'    => 'created_at',
		'to'      => 'recipients',
		'subject' => 'subject',
		'status'  => 'status',
	);

	/**
	 * The fields a stored message is built from, and what each one defaults to.
	 *
	 * One list, so a caller cannot store a column this class does not know
	 * about and cannot omit one it does.
	 *
	 * @return array<string, mixed> Field name to default value.
	 */
	public static function fields() {
		return array(
			'to'           => array(),
			'from_email'   => '',
			'subject'      => '',
			'message'      => '',
			'headers'      => array(),
			'attachments'  => array(),
			'content_type' => 'text/plain',
		);
	}

	/**
	 * Returns the log table's full name, prefix and all.
	 *
	 * @return string The table name.
	 */
	public static function table_name() {
		global $wpdb;

		return $wpdb->prefix . self::TABLE;
	}

	/**
	 * Creates or reconciles the log table. Hooked to activation.
	 *
	 * @return void
	 */
	public static function install() {
		global $wpdb;

		if ( ! function_exists( 'dbDelta' ) ) {
			require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		}

		$table = self::table_name();

		// dbDelta parses this string rather than executing it blind: the two
		// spaces after PRIMARY KEY and one field per line are load-bearing.
		$sql = "CREATE TABLE {$table} (
			id bigint(20) unsigned NOT NULL auto_increment,
			created_at datetime NOT NULL,
			status varchar(20) NOT NULL default '',
			recipients longtext NOT NULL,
			from_email varchar(320) NOT NULL default '',
			subject text NOT NULL,
			message longtext NOT NULL,
			headers longtext NOT NULL,
			attachments longtext NOT NULL,
			content_type varchar(100) NOT NULL default '',
			error text NOT NULL,
			PRIMARY KEY  (id),
			KEY created_at (created_at),
			KEY status (status)
		) " . $wpdb->get_charset_collate() . ';';

		dbDelta( $sql );

		update_option( self::DB_VERSION_OPTION, self::DB_VERSION );
	}

	/**
	 * Builds the table when the stored schema version is not the current one.
	 *
	 * Cheap enough to run on every request — the version is an autoloaded
	 * option — and it is what makes an upgraded plugin, or a site whose table
	 * was dropped by hand, repair itself without a reactivation.
	 *
	 * @return void
	 */
	public static function maybe_install() {
		if ( self::DB_VERSION === get_option( self::DB_VERSION_OPTION ) ) {
			return;
		}

		self::install();
	}

	/**
	 * Stores one message, and trims the log back to its cap.
	 *
	 * @param array<string, mixed> $message Message fields, as fields() names them.
	 * @param string               $status  One of the STATUS_* constants.
	 * @return int The new row id, or 0 if the row could not be written.
	 */
	public static function insert( array $message, $status ) {
		global $wpdb;

		$message = array_merge( self::fields(), array_intersect_key( $message, self::fields() ) );

		$written = $wpdb->insert(
			self::table_name(),
			array(
				'created_at'   => gmdate( 'Y-m-d H:i:s' ),
				'status'       => (string) $status,
				'recipients'   => (string) wp_json_encode( array_values( (array) $message['to'] ) ),
				'from_email'   => (string) $message['from_email'],
				'subject'      => (string) $message['subject'],
				'message'      => (string) $message['message'],
				'headers'      => (string) wp_json_encode( array_values( (array) $message['headers'] ) ),
				'attachments'  => (string) wp_json_encode( array_values( (array) $message['attachments'] ) ),
				'content_type' => (string) $message['content_type'],
				'error'        => '',
			),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
		);

		if ( ! $written ) {
			return 0;
		}

		$id = (int) $wpdb->insert_id;

		self::trim();

		return $id;
	}

	/**
	 * Rewrites one row's status, and the error that explains it.
	 *
	 * @param int    $id     Row id.
	 * @param string $status One of the STATUS_* constants.
	 * @param string $error  Optional. The reported failure.
	 * @return bool True when a row was changed.
	 */
	public static function set_status( $id, $status, $error = '' ) {
		global $wpdb;

		return (bool) $wpdb->update(
			self::table_name(),
			array(
				'status' => (string) $status,
				'error'  => (string) $error,
			),
			array( 'id' => (int) $id ),
			array( '%s', '%s' ),
			array( '%d' )
		);
	}

	/**
	 * Reads one stored message in full.
	 *
	 * @param int $id Row id.
	 * @return array<string, mixed>|null The row, or null when there is none.
	 */
	public static function find( $id ) {
		global $wpdb;

		$row = $wpdb->get_row(
			$wpdb->prepare(
				'SELECT * FROM %i WHERE id = %d',
				self::table_name(),
				(int) $id
			),
			ARRAY_A
		);

		return is_array( $row ) ? $row : null;
	}

	/**
	 * Reads one page of the log, newest first by default.
	 *
	 * The message body is deliberately not selected: the list shows who a
	 * message went to and what it was called, and a page of bodies is a payload
	 * nobody on that screen reads.
	 *
	 * @param int    $page     One-based page number.
	 * @param int    $per_page Rows per page.
	 * @param string $search   Optional. Filters to rows whose recipients or
	 *                         subject contain this text.
	 * @param string $orderby  Optional. One of the ORDERBY_COLUMNS keys.
	 * @param string $order    Optional. 'asc' or 'desc'.
	 * @return array{items: array[], total: int, pages: int, page: int} The page, and where it sits.
	 */
	public static function paginate( $page, $per_page, $search = '', $orderby = 'date', $order = 'desc' ) {
		global $wpdb;

		$page     = max( 1, (int) $page );
		$per_page = max( 1, (int) $per_page );
		$column   = self::orderby_column( $orderby );
		$total    = self::count( $search );
		$pages    = (int) ceil( $total / $per_page );
		$offset   = ( $page - 1 ) * $per_page;

		list( $term, $like ) = self::search_like( $search );

		// A sort direction is a SQL keyword, not a value — it cannot be bound
		// as a placeholder, so it is chosen between two literal query strings
		// rather than interpolated into one.
		if ( self::is_ascending( $order ) ) {
			$rows = $wpdb->get_results(
				$wpdb->prepare(
					'SELECT id, created_at, status, recipients, from_email, subject, content_type, attachments, error
					 FROM %i WHERE %s = \'\' OR recipients LIKE %s OR subject LIKE %s
					 ORDER BY %i ASC, id ASC LIMIT %d OFFSET %d',
					self::table_name(),
					$term,
					$like,
					$like,
					$column,
					$per_page,
					$offset
				),
				ARRAY_A
			);
		} else {
			$rows = $wpdb->get_results(
				$wpdb->prepare(
					'SELECT id, created_at, status, recipients, from_email, subject, content_type, attachments, error
					 FROM %i WHERE %s = \'\' OR recipients LIKE %s OR subject LIKE %s
					 ORDER BY %i DESC, id DESC LIMIT %d OFFSET %d',
					self::table_name(),
					$term,
					$like,
					$like,
					$column,
					$per_page,
					$offset
				),
				ARRAY_A
			);
		}

		return array(
			'items' => is_array( $rows ) ? $rows : array(),
			'total' => $total,
			'pages' => $pages,
			'page'  => $page,
		);
	}

	/**
	 * Reads every row matching a search, newest first by default — no paging.
	 *
	 * Built for CSV export: the log is capped at MAX_ROWS rows in total, so
	 * "every matching row" is always a bounded read, and the LIMIT here is a
	 * second, defensive cap rather than the thing that makes it safe.
	 *
	 * @param string $search  Optional. Filters to rows whose recipients or
	 *                        subject contain this text.
	 * @param string $orderby Optional. One of the ORDERBY_COLUMNS keys.
	 * @param string $order   Optional. 'asc' or 'desc'.
	 * @return array[] The matching rows.
	 */
	public static function search_all( $search = '', $orderby = 'date', $order = 'desc' ) {
		global $wpdb;

		$column = self::orderby_column( $orderby );

		list( $term, $like ) = self::search_like( $search );

		if ( self::is_ascending( $order ) ) {
			$rows = $wpdb->get_results(
				$wpdb->prepare(
					'SELECT id, created_at, status, recipients, from_email, subject, content_type, attachments, error
					 FROM %i WHERE %s = \'\' OR recipients LIKE %s OR subject LIKE %s
					 ORDER BY %i ASC, id ASC LIMIT %d',
					self::table_name(),
					$term,
					$like,
					$like,
					$column,
					self::MAX_ROWS
				),
				ARRAY_A
			);
		} else {
			$rows = $wpdb->get_results(
				$wpdb->prepare(
					'SELECT id, created_at, status, recipients, from_email, subject, content_type, attachments, error
					 FROM %i WHERE %s = \'\' OR recipients LIKE %s OR subject LIKE %s
					 ORDER BY %i DESC, id DESC LIMIT %d',
					self::table_name(),
					$term,
					$like,
					$like,
					$column,
					self::MAX_ROWS
				),
				ARRAY_A
			);
		}

		return is_array( $rows ) ? $rows : array();
	}

	/**
	 * Counts rows in the log, optionally filtered by the same search terms
	 * paginate() and search_all() use.
	 *
	 * @param string $search Optional. Filters to rows whose recipients or
	 *                       subject contain this text.
	 * @return int The number of matching messages.
	 */
	public static function count( $search = '' ) {
		global $wpdb;

		list( $term, $like ) = self::search_like( $search );

		return (int) $wpdb->get_var(
			$wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE %s = \'\' OR recipients LIKE %s OR subject LIKE %s',
				self::table_name(),
				$term,
				$like,
				$like
			)
		);
	}

	/**
	 * Deletes one stored message.
	 *
	 * @param int $id Row id.
	 * @return bool True when a row was removed.
	 */
	public static function delete( $id ) {
		global $wpdb;

		return (bool) $wpdb->delete(
			self::table_name(),
			array( 'id' => (int) $id ),
			array( '%d' )
		);
	}

	/**
	 * Drops the log table. Called from uninstall.
	 *
	 * @return void
	 */
	public static function drop() {
		global $wpdb;

		$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', self::table_name() ) );
	}

	/**
	 * Discards everything older than the newest MAX_ROWS rows.
	 *
	 * Two statements rather than one: MySQL will not delete from a table that
	 * the same statement's subquery reads.
	 *
	 * @return void
	 */
	private static function trim() {
		global $wpdb;

		$cutoff = $wpdb->get_var(
			$wpdb->prepare(
				'SELECT id FROM %i ORDER BY id DESC LIMIT 1 OFFSET %d',
				self::table_name(),
				self::MAX_ROWS
			)
		);

		if ( null === $cutoff ) {
			return;
		}

		$wpdb->query(
			$wpdb->prepare(
				'DELETE FROM %i WHERE id <= %d',
				self::table_name(),
				(int) $cutoff
			)
		);
	}

	/**
	 * Maps a requested sort key to the real column behind it.
	 *
	 * The only path a request-supplied `orderby` takes into SQL — an unknown
	 * key falls back to the default rather than reaching the query at all.
	 *
	 * @param string $orderby One of the ORDERBY_COLUMNS keys.
	 * @return string The column to sort by.
	 */
	private static function orderby_column( $orderby ) {
		return isset( self::ORDERBY_COLUMNS[ $orderby ] )
			? self::ORDERBY_COLUMNS[ $orderby ]
			: self::ORDERBY_COLUMNS['date'];
	}

	/**
	 * Whether a requested sort direction means ascending.
	 *
	 * A direction is a SQL keyword, not a value a placeholder can carry, so
	 * every caller uses this to choose between two literal query strings
	 * rather than interpolating the keyword into one.
	 *
	 * @param string $order 'asc' or 'desc'.
	 * @return bool True for ascending.
	 */
	private static function is_ascending( $order ) {
		return 'asc' === strtolower( (string) $order );
	}

	/**
	 * The two bound values every search-filtered query needs: the trimmed
	 * search text itself, and the LIKE pattern built from it.
	 *
	 * Every caller's WHERE clause reads
	 * `%s = '' OR recipients LIKE %s OR subject LIKE %s` — search is scoped
	 * to the two free-text columns the log's list screen shows, who a message
	 * went to and what it was called — and passes the LIKE pattern twice.
	 * That clause is always present in the query text; an empty search
	 * satisfies its own `= ''` check and so matches every row, rather than
	 * the query needing a second, WHERE-less shape for "no filter".
	 *
	 * @param string $search The search text, or an empty string for none.
	 * @return string[] `[ $term, $like ]` — the trimmed search text, then its LIKE pattern.
	 */
	private static function search_like( $search ) {
		global $wpdb;

		$search = trim( (string) $search );
		$like   = '%' . $wpdb->esc_like( $search ) . '%';

		return array( $search, $like );
	}
}
