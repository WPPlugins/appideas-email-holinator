import { useState } from 'react';
import { Badge, Button, Card, Col, ListGroup, Row } from 'react-bootstrap';
import { Beaker } from 'react-bootstrap-icons';
import { __ } from '@wordpress/i18n';
import PageHeader from '../../components/PageHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorAlert from '../../components/ErrorAlert';
import StatusBadge from '../../components/StatusBadge';
import TestEmailModal from '../../components/TestEmailModal';
import CollapsibleCard from '../../components/CollapsibleCard';
import Slot from '../../components/Slot';
import useMailStatus from '../../controllers/useMailStatus';
import useTestEmail from '../../controllers/useTestEmail';
import { useAppContext } from '../../context/AppContext';
import { getOverride } from '../../extensions/registry';
import {
	APP_MOUNT_ID,
	SLOT_TOOLS_ADVANCED_ROUTING,
	SLOT_TOOLS_ADVANCED_ROUTING_SUMMARY,
	SLOT_TOOLS_LICENSE,
} from '../../constants';
import './Tools.css';

/**
 * The Tools tab: what the two switches are doing right now, and a way to prove
 * it by sending a real message through them — plus whatever PRO has registered
 * at this screen's slots, each of which is absent rather than empty when it
 * has no override.
 *
 * @return {JSX.Element} The rendered tools panel.
 */
function Tools() {
	const { currentUser } = useAppContext();
	const status = useMailStatus();
	const testEmail = useTestEmail( currentUser?.email || '' );
	const [ advancedRoutingOpen, setAdvancedRoutingOpen ] = useState( false );

	// The dialog and its own error alert render inside the app's mount point,
	// because that is the only place this bundle's stylesheet reaches.
	const container = document.getElementById( APP_MOUNT_ID );

	// Registration happens synchronously before this bundle's own React
	// mount (see extensions/publish.js), so this is safe to read once here
	// rather than needing to react to a later change: a free-only install
	// gets no card at all, not an empty one.
	const hasAdvancedRouting = Boolean(
		getOverride( SLOT_TOOLS_ADVANCED_ROUTING )
	);

	// Read the same way, and for the same reason: no registration means no
	// row at all, rather than a card-shaped gap on a free-only install. What
	// it must never depend on is anything PRO's card then reports — a licence
	// surface that hides itself when the licence is missing is unrecoverable.
	const hasLicense = Boolean( getOverride( SLOT_TOOLS_LICENSE ) );

	return (
		<div className="aieh-tools">
			<PageHeader title={ __( 'Tools', 'appideas-email-holinator' ) } />

			<Row className="aieh-tools__row">
				<Col md={ 6 }>
					<Card className="aieh-tools__card">
						<Card.Header>
							<h2 className="aieh-tools__card-title">
								{ __( 'Status', 'appideas-email-holinator' ) }
							</h2>
						</Card.Header>
						<Card.Body>
							{ status.loading && <LoadingSpinner /> }
							<ErrorAlert message={ status.error } />
							{ ! status.loading && ! status.error && (
								<dl className="aieh-tools__facts">
									<StatusFact
										label={ __(
											'Block outgoing email',
											'appideas-email-holinator'
										) }
										on={ status.data.block_email }
										tone="danger"
									/>
									<StatusFact
										label={ __(
											'Log outgoing email',
											'appideas-email-holinator'
										) }
										on={ status.data.log_email }
										tone="warning"
									/>
								</dl>
							) }
						</Card.Body>
					</Card>
				</Col>

				<Col md={ 6 }>
					<Card className="aieh-tools__card">
						<Card.Header>
							<h2 className="aieh-tools__card-title">
								{ __( 'Test', 'appideas-email-holinator' ) }
							</h2>
						</Card.Header>
						<Card.Body>
							<p className="aieh-tools__help">
								{ __(
									'Send a real message through Holinator to see exactly what happens to it under the settings above.',
									'appideas-email-holinator'
								) }
							</p>
							<Button
								variant="outline-primary"
								onClick={ testEmail.open }
								disabled={ testEmail.sending }
							>
								<Beaker
									className="aieh-tools__beaker"
									aria-hidden="true"
								/>
								{ testEmail.tested
									? __(
											'Test again',
											'appideas-email-holinator'
									  )
									: __(
											'Test outgoing email',
											'appideas-email-holinator'
									  ) }
							</Button>

							{ testEmail.sending && (
								<div
									className="aieh-tools__transcript"
									role="status"
								>
									<LoadingSpinner
										label={ __(
											'Sending a test message…',
											'appideas-email-holinator'
										) }
									/>
									<p className="aieh-tools__transcript-stage">
										{ __(
											'Sending a test message…',
											'appideas-email-holinator'
										) }
									</p>
								</div>
							) }

							<ErrorAlert message={ testEmail.error } />

							{ ! testEmail.sending && testEmail.result && (
								<TestResult result={ testEmail.result } />
							) }
						</Card.Body>
					</Card>
				</Col>
			</Row>

			{ hasAdvancedRouting && (
				<Row className="aieh-tools__row">
					<Col md={ 12 }>
						<CollapsibleCard
							title={ __(
								'Advanced routing',
								'appideas-email-holinator'
							) }
							expanded={ advancedRoutingOpen }
							onToggle={ () =>
								setAdvancedRoutingOpen( ( open ) => ! open )
							}
							summary={
								<Slot
									name={ SLOT_TOOLS_ADVANCED_ROUTING_SUMMARY }
								/>
							}
						>
							<Slot
								name={ SLOT_TOOLS_ADVANCED_ROUTING }
								onRequestCollapse={ () =>
									setAdvancedRoutingOpen( false )
								}
							/>
						</CollapsibleCard>
					</Col>
				</Row>
			) }

			{ hasLicense && (
				<Row className="aieh-tools__row">
					<Col md={ 12 }>
						<Slot name={ SLOT_TOOLS_LICENSE } />
					</Col>
				</Row>
			) }

			<TestEmailModal
				show={ testEmail.show }
				to={ testEmail.to }
				onChangeTo={ testEmail.setTo }
				onSend={ testEmail.send }
				onCancel={ testEmail.cancel }
				container={ container }
			/>
		</div>
	);
}

/**
 * One switch's current state, as a labelled row.
 *
 * @param {Object}  props       Component props.
 * @param {string}  props.label What the switch is called.
 * @param {boolean} props.on    Whether it is currently on.
 * @param {string}  props.tone  The toolbar switch's own on-tone — 'danger' for
 *                              Block, 'warning' for Log — so the badge reads
 *                              as the same control, not a second opinion of it.
 * @return {JSX.Element} The rendered row.
 */
function StatusFact( { label, on, tone } ) {
	return (
		<div className="aieh-tools__fact">
			<dt className="aieh-tools__fact-label">{ label }</dt>
			<dd className="aieh-tools__fact-value">
				<Badge
					bg={ on ? false : 'secondary' }
					className={
						on ? `aieh-tools__badge--${ tone }` : undefined
					}
				>
					{ on
						? __( 'On', 'appideas-email-holinator' )
						: __( 'Off', 'appideas-email-holinator' ) }
				</Badge>
			</dd>
		</div>
	);
}

/**
 * The transcript of a completed test, and what it came to.
 *
 * @param {Object} props        Component props.
 * @param {Object} props.result The response from AIEH_Test_Email_Controller::create().
 * @return {JSX.Element} The rendered transcript.
 */
function TestResult( { result } ) {
	return (
		<div
			className="aieh-tools__transcript"
			data-testid="aieh-tools-transcript"
		>
			<ListGroup className="aieh-tools__steps">
				{ result.steps.map( ( step, index ) => (
					// The steps are a fixed narration replaced wholesale on
					// every send, never reordered or edited in place.
					<ListGroup.Item key={ index }>{ step }</ListGroup.Item>
				) ) }
			</ListGroup>
			<p className="aieh-tools__result">
				{ __( 'Result:', 'appideas-email-holinator' ) }{ ' ' }
				<StatusBadge status={ result.result } />
			</p>
			{ result.error && (
				<p className="aieh-tools__result-error">{ result.error }</p>
			) }
		</div>
	);
}

export { Tools };
export default Tools;
