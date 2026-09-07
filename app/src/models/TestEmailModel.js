import BaseModel from './BaseModel';
import { TEST_EMAIL_ROUTE } from '../constants';

/**
 * Data access for sending a real message through the mail path.
 *
 * Static methods and no React import, as every model here: this is the layer
 * between the transport and a controller hook, and nothing about it is stateful.
 */
class TestEmailModel extends BaseModel {
	/**
	 * Sends one real test message, and reports what became of it.
	 *
	 * @param {string} to The address to send it to.
	 * @return {Promise<Object>} Resolves with `{ to, steps, result, error }`.
	 */
	static async send( to ) {
		return BaseModel.post( TEST_EMAIL_ROUTE, { to } );
	}
}

export { TestEmailModel };
export default TestEmailModel;
