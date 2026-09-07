import './ToggleSwitch.css';

/**
 * The switch control, as a controlled React input — the SPA's own copy of
 * the markup AIEH_Toggle_Switch renders server-side, reusing the same
 * ToggleSwitch.css class names rather than restating the look. Published as
 * `window.AIEH.components.ToggleSwitch` for PRO's Advanced routing card to
 * build its three-way exclusive mode switches from, so a switch reads as
 * the same control wherever it renders.
 *
 * Presentational and stateless, same as the PHP renderer: what the switch
 * means and what happens when it changes are the caller's job.
 *
 * @param {Object}   props            Component props.
 * @param {string}   props.id         Element id for the input; also associates the visible label.
 * @param {string}   props.label      Visible label text.
 * @param {boolean}  props.checked    Whether the switch is on.
 * @param {Function} props.onChange   Called with the new checked value when the switch is toggled.
 * @param {string}   [props.tone]     One of 'warning' | 'danger', for the colour the switch takes when on.
 * @param {boolean}  [props.disabled] Whether the switch is disabled.
 * @return {JSX.Element} The rendered switch.
 */
function ToggleSwitch( {
	id,
	label,
	checked,
	onChange,
	tone = '',
	disabled = false,
} ) {
	const classes = [ 'aieh-toggle-switch' ];

	if ( tone ) {
		classes.push( `aieh-toggle-switch--${ tone }` );
	}

	return (
		<div className={ classes.join( ' ' ) }>
			<label className="aieh-toggle-switch__control" htmlFor={ id }>
				<input
					type="checkbox"
					role="switch"
					id={ id }
					className="aieh-toggle-switch__input"
					checked={ checked }
					disabled={ disabled }
					onChange={ ( event ) => onChange( event.target.checked ) }
				/>
				<span className="aieh-toggle-switch__track" aria-hidden="true">
					<span className="aieh-toggle-switch__thumb" />
				</span>
				<span className="aieh-toggle-switch__label">{ label }</span>
			</label>
		</div>
	);
}

export { ToggleSwitch };
export default ToggleSwitch;
