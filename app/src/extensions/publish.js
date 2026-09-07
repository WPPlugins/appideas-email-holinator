import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as ReactBootstrap from 'react-bootstrap';
import apiFetch from '../services/api';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import CollapsibleCard from '../components/CollapsibleCard';
import ToggleSwitch from '../components/ToggleSwitch';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import { registerComponent, registerFilter } from './registry';
import {
	EXTENSION_GLOBAL_KEY,
	EXTENSION_API_VERSION,
	OVERRIDE_SLOTS,
	EXTENSION_FILTERS,
} from '../constants';

/**
 * Publishes window.AIEH, the extension seam PRO's own bundle registers
 * into.
 *
 * Must be called at module-eval time, before FREE's own React mount — this
 * bundle defers its mount() to DOMContentLoaded (see index.jsx), but PRO's
 * extension script is enqueued as a WP dependent of this bundle's handle, so
 * it executes immediately after this module finishes evaluating and expects
 * window.AIEH to exist already for its own top-level registerComponent()
 * calls to succeed before the first render happens.
 *
 * `vendor` carries the exact module instances this bundle bundled (React is
 * not a WordPress external here — see app/webpack.config.js's
 * BUNDLED_PACKAGES), so PRO's own build must map its React/ReactDOM/
 * react-bootstrap imports to these via webpack externals rather than
 * bundling its own copies: a second React instance cannot run hooks inside
 * this bundle's tree or read its contexts.
 *
 * @return {void}
 */
function publish() {
	window[ EXTENSION_GLOBAL_KEY ] = {
		extensionApiVersion: EXTENSION_API_VERSION,
		slots: OVERRIDE_SLOTS,
		filters: EXTENSION_FILTERS,
		registerComponent,
		registerFilter,
		vendor: {
			React,
			ReactDOM,
			ReactDOMClient,
			ReactBootstrap,
		},
		apiFetch,
		useAppContext,
		// FREE's own shelf, not a second one: a PRO component rendered at a
		// Slot is inside FREE's ToastProvider, so its confirmations appear in
		// the same place, in the same chrome, as anything FREE raises itself.
		useToast,
		components: {
			CollapsibleCard,
			ToggleSwitch,
			LoadingSpinner,
			ErrorAlert,
		},
	};
}

export { publish };
export default publish;
