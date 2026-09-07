import { __, sprintf } from '@wordpress/i18n';
import apiFetch from '../services/api';
import {
	ADMIN_BAR_BLOCK,
	ADMIN_BAR_NODE_ID,
	FIELD_STATE,
	LOCKED_ATTRIBUTE,
	SETTING_ATTRIBUTE,
	SETTINGS_CHANGED_EVENT,
	SETTINGS_ROUTE,
	TOAST_AUTOHIDE_MS,
	TOGGLE_SWITCH_BLOCK,
} from '../constants';
import '../components/ToggleSwitch/ToggleSwitch.css';
import './adminbar.css';

/**
 * The toolbar node arrives from the server already showing the stored answer,
 * so nothing here fetches state or renders markup. This module does one job:
 * carry a change to the server, and make the node agree with what came back.
 */

const SELECTOR_SWITCH = `[${ SETTING_ATTRIBUTE }]`;
const SELECTOR_CONTROLS = `.${ ADMIN_BAR_BLOCK }__controls`;
const SELECTOR_MESSAGE = `.${ ADMIN_BAR_BLOCK }__message`;
const SELECTOR_SWITCH_LABEL = `.${ TOGGLE_SWITCH_BLOCK }__label`;
const STATE_MODIFIER = new RegExp( `^${ ADMIN_BAR_BLOCK }--` );
const TOAST_BLOCK = `${ ADMIN_BAR_BLOCK }__toast`;

/**
 * Reads every switch in the panel as a request body.
 *
 * @param {HTMLInputElement[]} inputs The panel's switches.
 * @return {Object} Setting name to boolean.
 */
function readSwitches( inputs ) {
	const body = {};

	inputs.forEach( ( input ) => {
		body[ input.getAttribute( SETTING_ATTRIBUTE ) ] = input.checked;
	} );

	return body;
}

/**
 * Sets every switch from a map of stored values.
 *
 * @param {HTMLInputElement[]} inputs The panel's switches.
 * @param {Object}             values Setting name to boolean.
 * @return {void}
 */
function showSwitches( inputs, values ) {
	inputs.forEach( ( input ) => {
		input.checked = !! values[ input.getAttribute( SETTING_ATTRIBUTE ) ];
	} );
}

/**
 * Makes the node show what the server just stored.
 *
 * The state modifier is rebuilt by convention from the state the server named,
 * so the colour the toolbar takes is decided in one place — on the server —
 * rather than derived a second time here.
 *
 * @param {Object} panel    The wired-up panel.
 * @param {Object} settings The stored settings and the state they produce.
 * @return {void}
 */
function applySettings( panel, settings ) {
	showSwitches( panel.inputs, settings );
	panel.confirmed = readSwitches( panel.inputs );

	Array.from( panel.node.classList )
		.filter( ( name ) => STATE_MODIFIER.test( name ) )
		.forEach( ( name ) => panel.node.classList.remove( name ) );

	panel.node.classList.add(
		`${ ADMIN_BAR_BLOCK }--${ settings[ FIELD_STATE ] }`
	);

	window.dispatchEvent(
		new CustomEvent( SETTINGS_CHANGED_EVENT, { detail: settings } )
	);
}

/**
 * Locks the panel while a change is in flight.
 *
 * A switch forced by a wp-config constant is already disabled when the panel
 * arrives, and stays that way whatever a save's start or finish would
 * otherwise do to it — busy is a state this cycles out of, and a forced
 * switch never does.
 *
 * @param {HTMLInputElement[]} inputs   The panel's switches.
 * @param {HTMLElement}        controls The element wrapping them.
 * @param {boolean}            busy     Whether a request is outstanding.
 * @return {void}
 */
function setBusy( inputs, controls, busy ) {
	inputs.forEach( ( input ) => {
		if ( input.hasAttribute( LOCKED_ATTRIBUTE ) ) {
			return;
		}

		input.disabled = busy;
	} );

	controls.setAttribute( 'aria-busy', busy ? 'true' : 'false' );
}

/**
 * Builds the toast the panel raises after a confirmed save.
 *
 * Built once at wire-up rather than per save, and left in the document empty:
 * a live region has to already be in the page for a screen reader to announce
 * what is put into it, and an element created at the moment of the save is not.
 *
 * Icons are dashicons because this bundle carries no icon package — wp-admin's
 * own font is the only source out here.
 *
 * @return {Object} The toast element, the node its message goes in, and its dismiss button.
 */
function buildToast() {
	const element = document.createElement( 'div' );
	element.className = TOAST_BLOCK;
	element.setAttribute( 'role', 'status' );
	element.hidden = true;

	const icon = document.createElement( 'span' );
	icon.className = `${ TOAST_BLOCK }-icon dashicons dashicons-yes-alt`;
	icon.setAttribute( 'aria-hidden', 'true' );

	const text = document.createElement( 'span' );
	text.className = `${ TOAST_BLOCK }-message`;

	const dismiss = document.createElement( 'button' );
	dismiss.type = 'button';
	dismiss.className = `${ TOAST_BLOCK }-dismiss`;
	dismiss.setAttribute(
		'aria-label',
		__( 'Dismiss', 'appideas-email-holinator' )
	);

	const dismissIcon = document.createElement( 'span' );
	dismissIcon.className = 'dashicons dashicons-no-alt';
	dismissIcon.setAttribute( 'aria-hidden', 'true' );
	dismiss.appendChild( dismissIcon );

	element.append( icon, text, dismiss );

	return { element, text, dismiss, timer: 0 };
}

/**
 * Shows the toast, and starts the clock that takes it away again.
 *
 * @param {Object} panel   The wired-up panel.
 * @param {string} message What the toast says.
 * @return {void}
 */
function showToast( panel, message ) {
	const { toast } = panel;

	window.clearTimeout( toast.timer );
	toast.text.textContent = message;
	toast.element.hidden = false;
	toast.timer = window.setTimeout(
		() => hideToast( panel ),
		TOAST_AUTOHIDE_MS
	);
}

/**
 * Takes the toast away, whether it timed out or was dismissed.
 *
 * @param {Object} panel The wired-up panel.
 * @return {void}
 */
function hideToast( panel ) {
	const { toast } = panel;

	window.clearTimeout( toast.timer );
	toast.element.hidden = true;
	toast.text.textContent = '';
}

/**
 * What the toast says about the switch that was just flipped.
 *
 * The value read back is the one the server stored, not the one the checkbox
 * shows — the same rule the switches themselves follow, so a save the server
 * answered differently is reported as what actually happened. A switch whose
 * label cannot be found still gets a confirmation, just a plainer one.
 *
 * @param {HTMLInputElement} input    The switch that changed.
 * @param {Object}           settings The stored settings the server returned.
 * @return {string} The message to show.
 */
function savedMessage( input, settings ) {
	const control = input.closest( `.${ TOGGLE_SWITCH_BLOCK }` );
	const label = control
		?.querySelector( SELECTOR_SWITCH_LABEL )
		?.textContent?.trim();

	if ( ! label ) {
		return __( 'Saved.', 'appideas-email-holinator' );
	}

	return settings[ input.getAttribute( SETTING_ATTRIBUTE ) ]
		? sprintf(
				/* translators: %s: the switch that was changed, e.g. "Block emails". */
				__( 'Saved. %s is now on.', 'appideas-email-holinator' ),
				label
		  )
		: sprintf(
				/* translators: %s: the switch that was changed, e.g. "Block emails". */
				__( 'Saved. %s is now off.', 'appideas-email-holinator' ),
				label
		  );
}

/**
 * Sends both switches, and reconciles the node with the response.
 *
 * @param {Object}             panel           The wired-up panel.
 * @param {HTMLElement}        panel.node      The toolbar list item.
 * @param {HTMLInputElement[]} panel.inputs    The panel's switches.
 * @param {HTMLElement}        panel.controls  The element wrapping the switches.
 * @param {HTMLElement}        panel.message   Where a failure is reported.
 * @param {Object}             panel.toast     The confirmation raised by a save that worked.
 * @param {Object}             panel.confirmed The switches as storage last confirmed them.
 * @param {HTMLInputElement}   input           The switch the administrator just flipped.
 * @return {Promise<void>} Resolves once the node reflects storage again.
 */
async function save( panel, input ) {
	const { inputs, controls, message } = panel;

	setBusy( inputs, controls, true );
	message.textContent = '';

	// Whatever the last save said is now a stale claim about a switch being
	// saved — including on the failure below, which must not leave a
	// confirmation of the change it just put back.
	hideToast( panel );

	try {
		const settings = await apiFetch( SETTINGS_ROUTE, {
			method: 'POST',
			body: JSON.stringify( readSwitches( inputs ) ),
		} );

		applySettings( panel, settings );
		showToast( panel, savedMessage( input, settings ) );
	} catch ( error ) {
		// A switch that did not save must never keep claiming it did — an
		// administrator reading "Block emails, on" has to be reading storage.
		// The click has already flipped the checkbox by the time this runs, so
		// what it goes back to is the last answer storage gave, not what the
		// control said a moment ago.
		showSwitches( inputs, panel.confirmed );

		message.textContent =
			error.message ||
			__(
				'Holinator could not save that change.',
				'appideas-email-holinator'
			);
	} finally {
		setBusy( inputs, controls, false );
	}
}

/**
 * Wires the toolbar panel's switches to the settings route.
 *
 * @param {Document} root Document to find the toolbar node in.
 * @return {boolean} True when a panel was found and wired.
 */
function initAdminBar( root = document ) {
	const node = root.getElementById( ADMIN_BAR_NODE_ID );

	if ( ! node ) {
		return false;
	}

	const controls = node.querySelector( SELECTOR_CONTROLS );
	const message = node.querySelector( SELECTOR_MESSAGE );
	const inputs = Array.from( node.querySelectorAll( SELECTOR_SWITCH ) );

	if ( ! controls || ! message || 0 === inputs.length ) {
		return false;
	}

	// The server rendered these, so what is on screen at this moment is what
	// storage holds — and is what a failed save has to be able to get back to.
	const panel = {
		node,
		inputs,
		controls,
		message,
		confirmed: readSwitches( inputs ),
		toast: buildToast(),
	};

	// Inside the node, not the panel: the panel is only on screen while the
	// toolbar item is hovered or focused, and a confirmation the administrator
	// has already moved the mouse away from is one nobody sees. The stylesheet
	// this bundle ships reaches nothing outside #wpadminbar either way.
	node.appendChild( panel.toast.element );
	panel.toast.dismiss.addEventListener( 'click', () => hideToast( panel ) );

	inputs.forEach( ( input ) => {
		input.addEventListener( 'change', () => save( panel, input ) );
	} );

	return true;
}

// The bundle is enqueued in the footer but still executes during parsing, so
// waiting for DOMContentLoaded guarantees the toolbar has been rendered.
if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', () => initAdminBar(), {
		once: true,
	} );
} else {
	initAdminBar();
}

export { initAdminBar };
export default initAdminBar;
