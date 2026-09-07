import { HashRouter } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/AppShell';
import AppRoutes from './routes';
import { ROUTER_FUTURE } from './constants';

/**
 * The app root: config and toast providers, routing, and the panel shell.
 *
 * ToastProvider wraps the router rather than sitting inside a view, because the
 * shelf it mounts is the one this screen has — a PRO component rendered at a
 * Slot raises its toasts here too, through window.AIEH.useToast.
 *
 * HashRouter, not BrowserRouter: this is a single PHP-rendered wp-admin screen
 * and the plugin owns no rewrite rules, so the route lives in the fragment —
 * never sent to the server — and a refresh always resolves to the real page.
 *
 * @return {JSX.Element} The rendered application.
 */
function App() {
	return (
		<AppProvider>
			<ToastProvider>
				<HashRouter future={ ROUTER_FUTURE }>
					<AppShell>
						<AppRoutes />
					</AppShell>
				</HashRouter>
			</ToastProvider>
		</AppProvider>
	);
}

export { App };
export default App;
