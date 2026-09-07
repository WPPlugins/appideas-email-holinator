import { Routes, Route } from 'react-router-dom';
import Log from '../views/Log';
import Tools from '../views/Tools';
import GetPro from '../views/GetPro';
import NotFound from '../views/NotFound';
import Slot from '../components/Slot';
import { applyFilters } from '../extensions/registry';
import {
	ROUTE_HOME,
	ROUTE_TOOLS,
	ROUTE_GET_PRO,
	SLOT_VIEW_GET_PRO,
	FILTER_ROUTES,
} from '../constants';

/**
 * The app's route table. A new view adds one entry here and one to TABS.
 *
 * `slot` is null for a view FREE publishes no override for, which is all of
 * them but one — see SLOT_VIEW_GET_PRO for why that view is the exception.
 */
const CORE_ROUTES = [
	{ path: ROUTE_HOME, slot: null, component: Log },
	{ path: ROUTE_TOOLS, slot: null, component: Tools },
	{ path: ROUTE_GET_PRO, slot: SLOT_VIEW_GET_PRO, component: GetPro },
];

/**
 * The app's route switch, as the routes filter left it.
 *
 * The not-found wildcard stays outside the filter, so no extension can remove
 * the answer an unrecognised route gets.
 *
 * @return {JSX.Element} The rendered route switch.
 */
function AppRoutes() {
	const routes = applyFilters( FILTER_ROUTES, CORE_ROUTES );

	return (
		<Routes>
			{ routes.map( ( { path, slot, component } ) => (
				<Route
					key={ path }
					path={ path }
					element={ <Slot name={ slot } fallback={ component } /> }
				/>
			) ) }
			<Route path="*" element={ <NotFound /> } />
		</Routes>
	);
}

export { AppRoutes, CORE_ROUTES };
export default AppRoutes;
