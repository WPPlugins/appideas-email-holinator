import { OVERRIDE_SLOTS, EXTENSION_FILTERS } from '../constants';

/**
 * Components PRO has registered, keyed by slot name. A Map, not an object,
 * so a slot name colliding with a built-in property (e.g. `constructor`)
 * can never be mistaken for a registration.
 */
const componentOverrides = new Map();

/**
 * Filter callbacks PRO has registered, keyed by filter name. Multiple
 * callbacks may register on the same name; each runs in registration order.
 */
const filterCallbacks = new Map();

/**
 * Reports an error from PRO's code without letting it interrupt FREE's own
 * render or registration flow.
 *
 * Rethrown on a fresh tick rather than logged directly: this file is loaded
 * by FREE's own bundle, where `console.*` is lint-banned, and a `setTimeout`
 * rethrow still reaches devtools/`window.onerror` for anyone watching.
 *
 * @param {Error} error The error PRO's code raised.
 * @return {void}
 */
function reportExtensionError( error ) {
	setTimeout( () => {
		throw error;
	}, 0 );
}

/**
 * Registers a component to render at a named slot. Last registration for a
 * given slot wins.
 *
 * Validates the slot name synchronously and throws on anything not in
 * OVERRIDE_SLOTS — registration calls run at PRO's module-eval time, before
 * FREE's own first render, so a thrown error here surfaces immediately at
 * the call site rather than as a silently-missing override discovered later.
 *
 * @param {string}                        slot      One of OVERRIDE_SLOTS.
 * @param {import('react').ComponentType} component The component to render at that slot.
 * @return {void}
 */
function registerComponent( slot, component ) {
	if ( ! OVERRIDE_SLOTS.includes( slot ) ) {
		throw new TypeError( `Unknown AIEH override slot: "${ slot }"` );
	}

	if ( 'function' !== typeof component ) {
		throw new TypeError(
			`AIEH.registerComponent("${ slot }", …) requires a component function`
		);
	}

	componentOverrides.set( slot, component );
}

/**
 * Returns the component registered at a slot, or null when nothing is.
 *
 * @param {string} slot One of OVERRIDE_SLOTS.
 * @return {import('react').ComponentType|null} The registered component, or null.
 */
function getOverride( slot ) {
	return componentOverrides.get( slot ) || null;
}

/**
 * Registers a callback to run when a named filter is applied. Same
 * fail-fast validation as registerComponent(), and for the same reason.
 *
 * @param {string}   name     One of EXTENSION_FILTERS.
 * @param {Function} callback Receives the current value, returns the next one.
 * @return {void}
 */
function registerFilter( name, callback ) {
	if ( ! EXTENSION_FILTERS.includes( name ) ) {
		throw new TypeError( `Unknown AIEH filter: "${ name }"` );
	}

	if ( 'function' !== typeof callback ) {
		throw new TypeError(
			`AIEH.registerFilter("${ name }", …) requires a function`
		);
	}

	const callbacks = filterCallbacks.get( name ) || [];
	callbacks.push( callback );
	filterCallbacks.set( name, callbacks );
}

/**
 * Runs every callback registered on a filter, in registration order, and
 * returns the final value.
 *
 * A throwing or undefined-returning callback is skipped rather than allowed
 * to break FREE's own render: this is FREE's own internal consumption
 * point, called from FREE's code, and a fault in PRO's callback must not
 * propagate into it any more than a fault in a registered component may
 * break the Slot rendering it (see Slot/index.jsx's OverrideBoundary).
 *
 * @param {string} name  One of EXTENSION_FILTERS.
 * @param {*}      value The value to filter.
 * @return {*} The filtered value.
 */
function applyFilters( name, value ) {
	const callbacks = filterCallbacks.get( name ) || [];

	return callbacks.reduce( ( current, callback ) => {
		try {
			const next = callback( current );

			return undefined === next ? current : next;
		} catch ( error ) {
			reportExtensionError( error );

			return current;
		}
	}, value );
}

/**
 * Clears every registration.
 *
 * Test-only: production code has no reason to reset a registry that is only
 * ever populated once, synchronously, before this bundle's first render.
 *
 * @return {void}
 */
function resetForTests() {
	componentOverrides.clear();
	filterCallbacks.clear();
}

export {
	registerComponent,
	getOverride,
	registerFilter,
	applyFilters,
	reportExtensionError,
	resetForTests,
};
