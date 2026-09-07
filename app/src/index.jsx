import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './tokens.css';
import App from './App';
import { APP_MOUNT_ID } from './constants';
import { publish } from './extensions/publish';

/**
 * Mounts the SPA into its wp-admin container.
 *
 * @return {void}
 */
function mount() {
	const container = document.getElementById( APP_MOUNT_ID );

	if ( container ) {
		createRoot( container ).render( <App /> );
	}
}

// Published synchronously at module-eval time, not deferred alongside
// mount() below: PRO's extension script is enqueued as a dependent of this
// bundle's handle, so it executes right after this module finishes and its
// own top-level registerComponent() calls need window.AIEH to already exist
// — well before DOMContentLoaded, and well before App's first render.
publish();

// The bundle is enqueued in the footer but still executes during parsing, so
// waiting for DOMContentLoaded guarantees the mount point exists.
if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', mount, { once: true } );
} else {
	mount();
}
