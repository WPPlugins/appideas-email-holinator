import { Card, Nav, Image } from 'react-bootstrap';
import { NavLink } from 'react-router-dom';
import ProBadge from '../ProBadge';
import { useAppContext } from '../../context/AppContext';
import { applyFilters } from '../../extensions/registry';
import { TABS, PRODUCT_NAME, BRAND_URL, FILTER_TABS } from '../../constants';
// The generated product mark — copied in from the wordpress-icon-generator
// repo, never redrawn here. See README-DEV.md § Icons and artwork. A default
// import of an SVG is its URL (here a data URI, wp-scripts' webpack config
// inlines anything this small) — the component only lives on the unused
// `ReactComponent` named export.
import productMarkUrl from '../../../../assets/icons/mail-holinator-tile.svg';
import './AppShell.css';

/**
 * Tabbed navigation shell wrapping every routed panel.
 *
 * @param {Object} props          Component props.
 * @param {*}      props.children The routed panel to render below the tabs.
 * @return {JSX.Element} The rendered app shell.
 */
function AppShell( { children } ) {
	const { pluginVersion } = useAppContext();

	// PRO removes its own upsell tab here. Read on every render rather than
	// memoised: registration is synchronous and finished before FREE's first
	// render, so there is nothing to cache and nothing that changes later.
	const tabs = applyFilters( FILTER_TABS, TABS );

	return (
		<div className="aieh-app-shell">
			<Card className="aieh-app-shell__card">
				<Card.Header className="aieh-app-shell__header">
					<Nav
						variant="tabs"
						as="nav"
						className="card-header-tabs aieh-app-shell__tabs"
					>
						{ tabs.map( ( tab ) => (
							<Nav.Link
								key={ tab.to }
								as={ NavLink }
								to={ tab.to }
								end={ tab.end }
								className="aieh-app-shell__tab"
							>
								{ tab.label }
								{ /* A real text node, not a CSS gap: a tab's
								     accessible name is concatenated from these
								     nodes, so without it a screen reader says
								     "GetPRO". */ }
								{ tab.badge && ' ' }
								{ tab.badge && (
									<ProBadge label={ tab.badge } />
								) }
							</Nav.Link>
						) ) }
					</Nav>
					<span className="aieh-app-shell__brand">
						<a
							className="aieh-app-shell__brand-link"
							href={ BRAND_URL }
							target="_blank"
							rel="noreferrer"
						>
							<Image
								className="aieh-app-shell__icon"
								src={ productMarkUrl }
								alt=""
							/>
							<span className="aieh-app-shell__name">
								{ PRODUCT_NAME }
							</span>
						</a>
						{ pluginVersion && (
							<span className="aieh-app-shell__version">
								{ pluginVersion }
							</span>
						) }
					</span>
				</Card.Header>
				<Card.Body className="aieh-app-shell__content">
					{ children }
				</Card.Body>
			</Card>
		</div>
	);
}

export { AppShell };
export default AppShell;
