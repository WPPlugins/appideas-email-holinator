import {
	Form,
	InputGroup,
	Button,
	OverlayTrigger,
	Tooltip,
} from 'react-bootstrap';
import { Search, ArrowClockwise, CloudArrowDown } from 'react-bootstrap-icons';
import { __ } from '@wordpress/i18n';
import './LogToolbar.css';

/**
 * The row above the log table: a live search on the left, a refresh and a CSV
 * download on the right.
 *
 * @param {Object}           props                Component props.
 * @param {string}           props.search         The search box's current value.
 * @param {Function}         props.onSearchChange Called with the new value as the field is edited.
 * @param {Function}         props.onRefresh      Called when the refresh button is pressed.
 * @param {boolean}          props.refreshing     Whether a background fetch is in flight.
 * @param {Function}         props.onDownload     Called when the CSV button is pressed.
 * @param {boolean}          props.downloading    Whether a CSV export is in flight.
 * @param {boolean}          props.disabled       Whether there is nothing to export.
 * @param {HTMLElement|null} props.container      Where the tooltip renders — see MessageModal for why.
 * @return {JSX.Element} The rendered toolbar.
 */
function LogToolbar( {
	search,
	onSearchChange,
	onRefresh,
	refreshing,
	onDownload,
	downloading,
	disabled,
	container,
} ) {
	return (
		<div className="aieh-log-toolbar">
			<InputGroup className="aieh-log-toolbar__search">
				<InputGroup.Text>
					<Search aria-hidden="true" />
				</InputGroup.Text>
				<Form.Control
					type="search"
					value={ search }
					onChange={ ( event ) =>
						onSearchChange( event.target.value )
					}
					placeholder={ __(
						'Search the log…',
						'appideas-email-holinator'
					) }
					aria-label={ __(
						'Search the log',
						'appideas-email-holinator'
					) }
				/>
			</InputGroup>
			<div className="aieh-log-toolbar__actions">
				<OverlayTrigger
					placement="top"
					container={ container }
					overlay={
						<Tooltip>
							{ __( 'Refresh', 'appideas-email-holinator' ) }
						</Tooltip>
					}
				>
					<Button
						type="button"
						variant="link"
						className="aieh-log-toolbar__refresh"
						onClick={ onRefresh }
						disabled={ refreshing }
						aria-label={ __(
							'Refresh log',
							'appideas-email-holinator'
						) }
					>
						<ArrowClockwise aria-hidden="true" />
					</Button>
				</OverlayTrigger>
				<OverlayTrigger
					placement="top"
					container={ container }
					overlay={
						<Tooltip>
							{ __( 'Download CSV', 'appideas-email-holinator' ) }
						</Tooltip>
					}
				>
					<Button
						type="button"
						variant="link"
						className="aieh-log-toolbar__csv"
						onClick={ onDownload }
						disabled={ disabled || downloading }
						aria-label={ __(
							'Download CSV',
							'appideas-email-holinator'
						) }
					>
						<CloudArrowDown aria-hidden="true" />
					</Button>
				</OverlayTrigger>
			</div>
		</div>
	);
}

export { LogToolbar };
export default LogToolbar;
