import { Link } from 'react-router-dom';
import { __ } from '@wordpress/i18n';
import PageHeader from '../../components/PageHeader';
import { ROUTE_HOME } from '../../constants';
import './NotFound.css';

/**
 * The wildcard route: a stale bookmarked fragment lands here rather than on a
 * blank panel.
 *
 * @return {JSX.Element} The rendered not-found panel.
 */
function NotFound() {
	return (
		<div className="aieh-not-found">
			<PageHeader
				title={ __( 'Not found', 'appideas-email-holinator' ) }
				description={ __(
					'That screen does not exist in Holinator.',
					'appideas-email-holinator'
				) }
			/>
			<Link to={ ROUTE_HOME }>
				{ __( 'Back to Holinator', 'appideas-email-holinator' ) }
			</Link>
		</div>
	);
}

export { NotFound };
export default NotFound;
