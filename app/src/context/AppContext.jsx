import { createContext, useContext } from 'react';

/**
 * What the app assumes before the server payload lands, and the full list of
 * keys `AIEH_Admin::inject_config()` is expected to publish. A component that
 * reads a key missing from here is reading something the server never sends.
 */
const defaults = {
	nonce: '',
	apiUrl: '/wp-json/',
	adminUrl: '/wp-admin/',
	siteName: '',
	pluginVersion: '',
	currentUser: null,
};

const AppContext = createContext( defaults );

/**
 * Provides the server-injected plugin config (window.AIEHConfig) to the app.
 *
 * @param {Object} props          Component props.
 * @param {*}      props.children Child elements to render within the provider.
 * @return {JSX.Element} The context provider wrapping its children.
 */
function AppProvider( { children } ) {
	const config = { ...defaults, ...( window.AIEHConfig || {} ) };

	return (
		<AppContext.Provider value={ config }>{ children }</AppContext.Provider>
	);
}

/**
 * Reads the current plugin config from AppContext.
 *
 * @return {Object} The merged default and server-injected config values.
 */
function useAppContext() {
	return useContext( AppContext );
}

export { AppContext, AppProvider, useAppContext };
export default AppProvider;
