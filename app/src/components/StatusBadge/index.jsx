import { Badge } from 'react-bootstrap';
import {
	STATUS_BLOCKED,
	STATUS_SENT,
	STATUS_FAILED,
	STATUS_LABELS,
} from '../../constants';
import './StatusBadge.css';

/**
 * The tone each stored status is said in. The label itself lives in
 * STATUS_LABELS — the CSV export needs the same text this badge shows.
 */
const TONES = {
	[ STATUS_BLOCKED ]: { bg: 'danger' },
	[ STATUS_SENT ]: { bg: 'success' },
	[ STATUS_FAILED ]: { bg: 'warning' },
};

/**
 * Says what happened to one message.
 *
 * @param {Object} props        Component props.
 * @param {string} props.status One of the log's status values.
 * @return {JSX.Element} The rendered badge.
 */
function StatusBadge( { status } ) {
	const tone = TONES[ status ];

	if ( ! tone ) {
		return (
			<Badge bg="secondary" className="aieh-status-badge">
				{ status }
			</Badge>
		);
	}

	return (
		<Badge bg={ tone.bg } className="aieh-status-badge">
			{ STATUS_LABELS[ status ] }
		</Badge>
	);
}

export { StatusBadge, TONES };
export default StatusBadge;
