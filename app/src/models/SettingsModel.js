import BaseModel from './BaseModel';
import { SETTINGS_ROUTE } from '../constants';

/**
 * Data access for the two switches.
 *
 * Static methods and no React import, as every model here: this is the layer
 * between the transport and a controller hook, and nothing about it is stateful.
 */
class SettingsModel extends BaseModel {
	/**
	 * Fetches the switches as they are currently stored.
	 *
	 * @return {Promise<Object>} Resolves with `{ block_email, log_email, state }`.
	 */
	static async get() {
		return BaseModel.get( SETTINGS_ROUTE );
	}
}

export { SettingsModel };
export default SettingsModel;
