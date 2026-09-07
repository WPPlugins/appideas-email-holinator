import { __ } from '@wordpress/i18n';

/**
 * Every string in this file that an administrator reads is wrapped for
 * translation; the identifiers, routes, slugs, and CSS class fragments beside
 * them deliberately are not. The product names are proper nouns and stay as
 * written.
 *
 * These calls run at module scope, which is safe: wp_set_script_translations
 * prints the locale data as a `before` inline script on this bundle's handle,
 * so wp.i18n is already populated when this module first evaluates.
 */

/** DOM id of the SPA mount point rendered by templates/admin-app.php. */
export const APP_MOUNT_ID = 'aieh-admin-app';

/**
 * DOM id of the toolbar list item, as WordPress renders it.
 *
 * `wp-admin-bar-` is the prefix WP_Admin_Bar puts in front of every node id;
 * the rest is AIEH_Admin_Bar::NODE_ID.
 */
export const ADMIN_BAR_NODE_ID = 'wp-admin-bar-aieh-holinator';

/** BEM block the toolbar node's class names are built from — AIEH_Admin_Bar::BLOCK. */
export const ADMIN_BAR_BLOCK = 'aieh-adminbar';

/** BEM block the switch control's class names are built from — AIEH_Toggle_Switch::BLOCK. */
export const TOGGLE_SWITCH_BLOCK = 'aieh-toggle-switch';

/** Attribute naming which stored setting a switch writes — AIEH_Toggle_Switch::SETTING_ATTRIBUTE. */
export const SETTING_ATTRIBUTE = 'data-aieh-setting';

/** Attribute marking a switch as forced by a wp-config constant — AIEH_Toggle_Switch::LOCKED_ATTRIBUTE. */
export const LOCKED_ATTRIBUTE = 'data-aieh-locked';

/** Route, relative to the plugin's REST namespace, that reads and stores the switches. */
export const SETTINGS_ROUTE = 'settings';

/** Response field carrying the state the switches reduce to — AIEH_Settings_Controller::FIELD_STATE. */
export const FIELD_STATE = 'state';

/**
 * Window event the toolbar bundle fires once a save is confirmed by storage.
 *
 * The toolbar and the SPA are two separate bundles sharing one page — this is
 * the one wire between them, carrying the same settings payload the REST route
 * itself returns, so a switch flipped in the ever-present toolbar is reflected
 * anywhere in the SPA without a re-fetch.
 */
export const SETTINGS_CHANGED_EVENT = 'aieh-settings-changed';

/** Setting key: hold outbound mail — AIEH_Settings::BLOCK_EMAIL. */
export const BLOCK_EMAIL = 'block_email';

/** Setting key: record outbound mail — AIEH_Settings::LOG_EMAIL. */
export const LOG_EMAIL = 'log_email';

/** Route, relative to the plugin's REST namespace, that reads and deletes logged mail. */
export const LOG_ROUTE = 'log';

/** Route, relative to the plugin's REST namespace, that reads every matching row for CSV export. */
export const LOG_EXPORT_ROUTE = 'log/export';

/** Rows one page of the log holds — AIEH_Log_Controller::DEFAULT_PER_PAGE. */
export const LOG_PER_PAGE = 25;

/** How long the log's search box waits after the last keystroke before it fetches. */
export const SEARCH_DEBOUNCE_MS = 500;

/** Sort keys the log's column headers use — AIEH_Mail_Log::ORDERBY_COLUMNS. */
export const ORDERBY_DATE = 'date';
export const ORDERBY_TO = 'to';
export const ORDERBY_SUBJECT = 'subject';
export const ORDERBY_STATUS = 'status';

/** Sort directions the log's column headers use. */
export const ORDER_ASC = 'asc';
export const ORDER_DESC = 'desc';

/** Route, relative to the plugin's REST namespace, that sends a real test message. */
export const TEST_EMAIL_ROUTE = 'test-email';

/**
 * What the log says happened to a message — the AIEH_Mail_Log STATUS_*
 * constants, and the only values the `status` field ever carries.
 */
export const STATUS_BLOCKED = 'blocked';
export const STATUS_SENT = 'sent';
export const STATUS_FAILED = 'failed';

/**
 * What each stored status is called on screen — read by the log table's
 * status badge and by the CSV export, so the two always agree.
 *
 * "Sent" is the careful word: WordPress knows the message was handed over and
 * nothing more, so nothing here may promise it arrived.
 */
export const STATUS_LABELS = {
	[ STATUS_BLOCKED ]: __( 'Held', 'appideas-email-holinator' ),
	[ STATUS_SENT ]: __( 'Sent', 'appideas-email-holinator' ),
	[ STATUS_FAILED ]: __( 'Failed', 'appideas-email-holinator' ),
};

/** The content type that means a stored message is markup rather than prose. */
export const CONTENT_TYPE_HTML = 'text/html';

/** How long a toast stays on screen before it dismisses itself, in ms. */
export const TOAST_AUTOHIDE_MS = 6000;

/** Toast variant: a plain statement, and the default when none is named. */
export const TOAST_VARIANT_INFO = 'info';

/** Toast variant: something the administrator asked for happened. */
export const TOAST_VARIANT_SUCCESS = 'success';

/** Toast variant: something the administrator asked for did not happen. */
export const TOAST_VARIANT_DANGER = 'danger';

/** The product name, unprefixed, as the panel header's brand reports it. */
export const PRODUCT_NAME = 'Email Holinator';

/** The two tiers, as an identifier. */
export const TIER_FREE = 'free';
export const TIER_PRO = 'pro';

/**
 * What each tier is called on screen.
 *
 * "PRO" is uppercase everywhere it is read, including inside running prose —
 * it is the brand's own spelling of the tier, not an abbreviation. Only the
 * identifiers beside it stay lowercase, and nobody the rule is for reads those.
 */
export const TIER_LABELS = {
	[ TIER_FREE ]: __( 'Free', 'appideas-email-holinator' ),
	[ TIER_PRO ]: 'PRO',
};

/** The paid plugin's full name, as the Get PRO tab's heading reports it. */
export const PRO_PRODUCT_NAME = 'APPideas Email Holinator PRO';

/** Where the product name in the panel header sends an admin, in a new tab. */
export const BRAND_URL = 'https://appideas.com/email-holinator/';

/** Where the Get PRO tab's call to action lands — the buy panel on the product page. */
export const GET_PRO_URL = `${ BRAND_URL }#aim-buy`;

/**
 * The opening sentence of the upsell.
 *
 * "everything that goes out through `wp_mail()`" is the exact claim and must
 * not be relaxed into "all outgoing email": a plugin that calls PHP's mail()
 * directly, or opens its own SMTP socket, is out of this plugin's reach and
 * undetectable from it.
 */
export const GET_PRO_INTRO = __(
	'This plugin holds outgoing email with one switch: everything that goes out through wp_mail(), or nothing. PRO adds the exceptions. Let named people through while the rest stays held, hold only the people you name, or forward what matches to one address you can actually read — with the rules written against the WordPress accounts and roles you already manage.',
	'appideas-email-holinator'
);

/**
 * The sentence that answers the question stopping an administrator clicking,
 * which is why it sits above the button rather than under it.
 *
 * Deliberately not "everything it adds appears on this screen": PRO adds no
 * admin page, but it does change the Plugins screen, can raise a grace-window
 * notice, and can deactivate itself on a definitive licence denial. The
 * stronger form would be false three times over.
 */
export const GET_PRO_REASSURANCE = __(
	'PRO installs alongside this plugin rather than replacing it — it needs this one and will not activate without it — and adds no admin screen of its own: its controls appear inside this plugin\u2019s own Tools tab.',
	'appideas-email-holinator'
);

/**
 * The purchase condition, on its own line beside the button.
 *
 * Two rules come with it, both settled and both easy to undo by accident:
 *
 * It is not a comparison table row. Free is unlimited-sites too, so the row
 * would read "unlimited / unlimited" — a parity row that makes PRO look no
 * better at the exact moment the table is meant to do the opposite. Unlimited
 * sites is a purchase condition, not a feature, which is why it sits here.
 *
 * And no price ever appears on this tab. Terms only. This tab ships inside the
 * FREE plugin, which goes to wordpress.org and updates on their schedule rather
 * than ours — a stale figure would sit in every installed copy with no fast way
 * to correct it.
 *
 * A third clause, "and no seat to run out of", was cut after it had already
 * passed verification. It was redundant — "covers every site you run" forecloses
 * a seat limit on its own — and it was the most expensive sentence here to be
 * wrong about, because its truth rested on an invariant held in the licence
 * issuer rather than in either plugin. Do not restore it as an oversight.
 */
export const GET_PRO_LICENCE_NOTE = __(
	'One licence covers every site you run, and there is no per-site pricing.',
	'appideas-email-holinator'
);

/**
 * The call to action, on both buttons.
 *
 * Three alternatives were rejected and none should be reopened: "See what PRO
 * can do" (this tab is what PRO can do), "Go PRO" (GoPro is another company's
 * brand, and the half-second of doubt is spent at the worst moment), and "Get
 * PRO" (the tab being read already says Get PRO, so the button looks like it
 * only navigates there).
 */
export const GET_PRO_CTA_LABEL = __(
	'Get PRO Now',
	'appideas-email-holinator'
);

/** Heading over the tier comparison. */
export const GET_PRO_TABLE_TITLE = __(
	'Free and PRO, side by side',
	'appideas-email-holinator'
);

/**
 * What PRO adds, one card each. Six, so the two-column grid fills exactly.
 *
 * `id` is a class-name and test-id fragment, never read by an administrator,
 * so it is not translated.
 */
export const PRO_FEATURES = [
	{
		id: 'allow-list',
		title: __(
			'Let yourself through while the rest stays held',
			'appideas-email-holinator'
		),
		body: __(
			'With Block on, this plugin holds everything. PRO\u2019s allow list names the accounts and roles that still get their mail — you, and whoever else is testing — and everything else stays held. It is the exception a staging site actually needs, and the one you would otherwise make by turning the switch off and hoping.',
			'appideas-email-holinator'
		),
	},
	{
		id: 'block-list',
		title: __(
			'Hold only the people you name',
			'appideas-email-holinator'
		),
		body: __(
			'The reverse: mail goes out as usual, and only the accounts and roles on the list are held. One account, or one whole role, kept out of the outbound path while the rest of the site behaves normally. A recipient with no WordPress account on this site is on no list, so in this mode their mail goes out.',
			'appideas-email-holinator'
		),
	},
	{
		id: 'forward',
		title: __(
			'Send what matches to one address you can read',
			'appideas-email-holinator'
		),
		body: __(
			'Forward mode redirects matching messages to a single address instead of holding them. The log records the address the message actually went to rather than the one it was addressed to, so the trail matches what happened. One destination, site-wide — not one per rule.',
			'appideas-email-holinator'
		),
	},
	{
		id: 'people-not-addresses',
		title: __(
			'Rules name people, not addresses',
			'appideas-email-holinator'
		),
		body: __(
			'Lists are built by searching WordPress users and roles; the one address you ever type is the forward destination. A rule that names the Administrator role keeps working when the team changes — roles resolve when the message is sent, not when the list is saved — and there is no address list to maintain. The limit that follows from it: mail to anyone without an account on this site — customers, mailing lists — can never match a rule, and a rule only ever acts on a message with a single recipient.',
			'appideas-email-holinator'
		),
	},
	{
		id: 'switch-in-charge',
		title: __(
			'The switch is still in charge',
			'appideas-email-holinator'
		),
		body: __(
			'Advanced routing does nothing at all while Block is off, and the check that stops it happens in this plugin rather than in PRO. So it cannot start holding mail on a site that was sending normally, and turning the switch off returns the site to exactly what it does today.',
			'appideas-email-holinator'
		),
	},
	{
		id: 'lapse',
		title: __(
			'A lapsed licence never releases held mail',
			'appideas-email-holinator'
		),
		body: __(
			'If the licence stops being valid, allow and forward stop overriding and the site falls back to holding everything, as it does without PRO. A block list keeps holding. A billing problem can make a site quieter than you configured it; it can never make it send something you had stopped.',
			'appideas-email-holinator'
		),
	},
];

/**
 * The tier comparison, one row each. A boolean renders as a mark; a string
 * renders as itself.
 *
 * Three rows are deliberately parity or deliberately negative and a later
 * editor will want to cut them. They stay. The log cap and the export limit
 * are identical in both tiers because PRO does not touch the log, and printing
 * that is what makes the rest of the column believable; the last row exists so
 * a buyer who arrives wanting content filtering finds out here rather than
 * after paying.
 */
export const PRO_COMPARISON_ROWS = [
	{
		feature: __(
			'Hold everything WordPress sends through wp_mail()',
			'appideas-email-holinator'
		),
		free: true,
		pro: true,
	},
	{
		// Body only. Headers are stored and returned by the REST route, but
		// nothing renders them, so claiming them here would be false on screen.
		feature: __(
			'Log every message, with its full body',
			'appideas-email-holinator'
		),
		free: true,
		pro: true,
	},
	{
		feature: __(
			'Read and resend a stored message',
			'appideas-email-holinator'
		),
		free: true,
		pro: true,
	},
	{
		// Its own row rather than the word "search" in the one above: the search
		// is a LIKE over recipients and subject and nothing else, and the bare
		// verb would invite the one reading it does not support — searching
		// inside the message.
		feature: __( 'Search the log', 'appideas-email-holinator' ),
		free: __( 'By recipient or subject', 'appideas-email-holinator' ),
		pro: __( 'By recipient or subject', 'appideas-email-holinator' ),
	},
	{
		feature: __( 'Export the log', 'appideas-email-holinator' ),
		free: __(
			'CSV, seven columns, no message body',
			'appideas-email-holinator'
		),
		pro: __(
			'CSV, seven columns, no message body',
			'appideas-email-holinator'
		),
	},
	{
		// No mention of time anywhere: the cap is a row count, there is no
		// retention setting of any kind, and on a busy site 1,000 rows is an hour.
		feature: __( 'Messages kept in the log', 'appideas-email-holinator' ),
		free: __( 'The newest 1,000', 'appideas-email-holinator' ),
		pro: __( 'The newest 1,000', 'appideas-email-holinator' ),
	},
	{
		feature: __( 'Exceptions to the hold', 'appideas-email-holinator' ),
		free: __( 'None — all, or nothing', 'appideas-email-holinator' ),
		pro: __( 'By WordPress account or role', 'appideas-email-holinator' ),
	},
	{
		feature: __(
			'Recipients a rule can act on',
			'appideas-email-holinator'
		),
		free: '—',
		pro: __(
			'Messages with a single recipient',
			'appideas-email-holinator'
		),
	},
	{
		feature: __(
			'Let named people through while the rest is held',
			'appideas-email-holinator'
		),
		free: false,
		pro: true,
	},
	{
		feature: __(
			'Hold only the people you name',
			'appideas-email-holinator'
		),
		free: false,
		pro: true,
	},
	{
		feature: __(
			'Forward matching mail to one address',
			'appideas-email-holinator'
		),
		free: false,
		pro: true,
	},
	{
		feature: __(
			'Rules on subject, content or sender',
			'appideas-email-holinator'
		),
		free: false,
		pro: false,
	},
];

export const ROUTE_HOME = '/';

export const ROUTE_TOOLS = '/tools';

/**
 * The upsell tab's route. FREE-only: PRO removes the tab and blanks the view
 * through FILTER_TABS and SLOT_VIEW_GET_PRO, so an administrator who already
 * has PRO is never invited to buy it again.
 */
export const ROUTE_GET_PRO = '/get-pro';

/**
 * React Router v7 behaviours opted into early, shared by the app and its tests.
 * Every link target here is absolute, so the splat-path change is a no-op for us.
 */
export const ROUTER_FUTURE = {
	v7_startTransition: true,
	v7_relativeSplatPath: true,
};

/**
 * Global key `window.AIEH` is published under — the seam PRO's extension
 * bundle registers into. Mirrors the Site Syncinator pair's `window.AISS`.
 */
export const EXTENSION_GLOBAL_KEY = 'AIEH';

/**
 * Version of the `window.AIEH` surface (registry shape, published vendor/
 * components/hooks). PRO checks this before registering anything, so a
 * breaking change here is the signal PRO's own feature-detection reads.
 */
export const EXTENSION_API_VERSION = 1;

/**
 * Slot name for the Advanced routing card's collapsed-state summary line —
 * rendered only while the card is collapsed. PRO registers the component that
 * fills it; no fallback exists, because the whole card is absent when PRO
 * has not registered here (see SLOT_TOOLS_ADVANCED_ROUTING).
 */
export const SLOT_TOOLS_ADVANCED_ROUTING_SUMMARY =
	'tools:advanced-routing-summary';

/**
 * Slot name for the Advanced routing card's expanded body — mounted only
 * while the card is expanded, unmounted the moment it collapses. Whether
 * this slot has a registered override is also what the Tools view reads to
 * decide whether to render the card's chrome at all: a free-only install
 * with no PRO registration shows no card, not an empty one.
 */
export const SLOT_TOOLS_ADVANCED_ROUTING = 'tools:advanced-routing';

/**
 * Slot name for a licence card at the foot of the Tools tab.
 *
 * Deliberately generic — FREE renders a full-width column and nothing else,
 * because what a licence card says in each of its states is PRO's copy, not
 * something FREE should presume a heading for. FREE ships no licensing of any
 * kind and never will; this is a place to stand, not a feature.
 *
 * It is gated on PRO having registered here, exactly as the Advanced routing
 * card is — and on nothing else. Never gate it on a licence being valid: an
 * unlicensed site is precisely the site that needs somewhere to paste a key,
 * and a surface that disappears without one leaves no way back.
 */
export const SLOT_TOOLS_LICENSE = 'tools:license';

/**
 * Slot name for the whole Get PRO view, and the only whole-view slot FREE
 * publishes.
 *
 * Every other slot here is a card inside a view FREE keeps ownership of,
 * for the reason recorded in the ui.extension-registry contract: a view
 * override makes PRO re-implement FREE's own cards to add one of its own.
 * This view is the exception because PRO's answer to it is to render
 * nothing at all — there is no FREE content underneath worth keeping, so
 * there is nothing for PRO to re-implement.
 *
 * Registering here is how a bookmarked #/get-pro stays resolvable after PRO
 * has removed the tab: the route survives, and PRO's blank component answers
 * it instead of FREE's pitch. Removing the route as well would turn that
 * bookmark into Not Found.
 */
export const SLOT_VIEW_GET_PRO = 'view:get-pro';

/**
 * Every slot name `window.AIEH.registerComponent()` accepts. Registration
 * validates against this list and throws on anything else, so a typo in a
 * slot name fails at PRO's own registration call rather than silently
 * rendering nothing.
 */
export const OVERRIDE_SLOTS = [
	SLOT_TOOLS_ADVANCED_ROUTING_SUMMARY,
	SLOT_TOOLS_ADVANCED_ROUTING,
	SLOT_TOOLS_LICENSE,
	SLOT_VIEW_GET_PRO,
];

/**
 * Filter name for the tab strip: receives TABS, returns the tabs to render.
 *
 * PRO's one use for it is removing the Get PRO tab once PRO is installed, so
 * an administrator is not sold something they already own.
 */
export const FILTER_TABS = 'tabs';

/**
 * Filter name for the route table: receives CORE_ROUTES, returns the routes
 * to register.
 *
 * Published for symmetry with FILTER_TABS, and deliberately not the mechanism
 * PRO is expected to use for the Get PRO tab — removing that route would turn
 * a bookmarked #/get-pro into Not Found. SLOT_VIEW_GET_PRO is the answer
 * there; this filter is for a route PRO genuinely adds or replaces later.
 */
export const FILTER_ROUTES = 'routes';

/**
 * Every filter name `window.AIEH.registerFilter()` accepts. Registration
 * validates against this list and throws on anything else, so a typo fails at
 * PRO's own call rather than as a filter that silently never runs.
 */
export const EXTENSION_FILTERS = [ FILTER_TABS, FILTER_ROUTES ];

/**
 * The tab strip above the routed panel. A new view adds a route in
 * `routes/index.jsx` and a line here, and nothing else changes.
 *
 * This is the value FILTER_TABS filters, so what an administrator sees is
 * this list as PRO left it — never this list itself.
 */
export const TABS = [
	{
		to: ROUTE_HOME,
		label: __( 'Email log', 'appideas-email-holinator' ),
		end: true,
	},
	{
		to: ROUTE_TOOLS,
		label: __( 'Tools', 'appideas-email-holinator' ),
		end: true,
	},
	{
		to: ROUTE_GET_PRO,
		label: __( 'Get', 'appideas-email-holinator' ),
		badge: TIER_LABELS[ TIER_PRO ],
		end: false,
	},
];
