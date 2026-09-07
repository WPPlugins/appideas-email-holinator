import { Component } from 'react';
import { getOverride, reportExtensionError } from '../../extensions/registry';

/**
 * Renders PRO's registered override for a slot, or falls back to FREE's own
 * component if a fallback was given and nothing is registered.
 *
 * PRO's code runs inside this render tree but is not FREE's to trust: a
 * throwing override falls back rather than taking the rest of the page down
 * with it (see OverrideBoundary below). Whatever a Slot is not given for
 * `fallback` and has no override for renders nothing.
 *
 * @param {Object}                        props            Component props.
 * @param {?string}                       [props.name]     Slot name, one of OVERRIDE_SLOTS. Null looks nothing up
 *                                                         and renders the fallback — the route table passes null
 *                                                         for the views FREE publishes no slot for.
 * @param {import('react').ComponentType} [props.fallback] FREE's own component to render when nothing is registered.
 * @param {Object}                        [props.rest]     Forwarded to whichever component renders.
 * @return {JSX.Element|null} The rendered override, fallback, or nothing.
 */
function Slot( { name = null, fallback, ...rest } ) {
	const Override = name ? getOverride( name ) : null;

	if ( Override ) {
		return (
			<OverrideBoundary override={ Override } fallback={ fallback }>
				{ rest }
			</OverrideBoundary>
		);
	}

	const Fallback = fallback;

	return Fallback ? <Fallback { ...rest } /> : null;
}

/**
 * Catches a render error thrown by a registered override and falls back to
 * FREE's own component instead, reporting the error asynchronously rather
 * than letting it propagate. This is what makes "PRO can never break FREE's
 * screen" true rather than aspirational.
 */
class OverrideBoundary extends Component {
	/**
	 * @param {Object} props Component props.
	 */
	constructor( props ) {
		super( props );
		this.state = { hasError: false };
	}

	/**
	 * @return {Object} The state update a thrown render error triggers.
	 */
	static getDerivedStateFromError() {
		return { hasError: true };
	}

	/**
	 * @param {Error} error The error the override's render threw.
	 * @return {void}
	 */
	componentDidCatch( error ) {
		reportExtensionError( error );
	}

	/**
	 * @return {JSX.Element|null} The override, its fallback after an error, or nothing.
	 */
	render() {
		if ( this.state.hasError ) {
			const Fallback = this.props.fallback;

			return Fallback ? <Fallback { ...this.props.children } /> : null;
		}

		const Override = this.props.override;

		return <Override { ...this.props.children } />;
	}
}

export { Slot };
export default Slot;
