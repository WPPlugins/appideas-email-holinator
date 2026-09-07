import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from 'react';
import ToastShelf from '../components/ToastShelf';
import { TOAST_VARIANT_INFO } from '../constants';

const ToastContext = createContext( null );

/**
 * App-wide toast state: mounts the shelf once, and hands showToast to anything
 * inside it — including a PRO component rendered at a Slot, which reaches this
 * through window.AIEH.useToast rather than a second toast stack of its own.
 *
 * @param {Object} props          Component props.
 * @param {*}      props.children The subtree that may raise toasts.
 * @return {JSX.Element} The provider, with its shelf.
 */
function ToastProvider( { children } ) {
	const [ toasts, setToasts ] = useState( [] );
	const nextId = useRef( 1 );

	const dismissToast = useCallback( ( id ) => {
		setToasts( ( current ) =>
			current.filter( ( toast ) => id !== toast.id )
		);
	}, [] );

	const showToast = useCallback(
		( {
			title,
			message,
			variant = TOAST_VARIANT_INFO,
			autohide = true,
		} ) => {
			const id = nextId.current;
			nextId.current += 1;

			setToasts( ( current ) => [
				...current,
				{ id, title, message, variant, autohide },
			] );

			return id;
		},
		[]
	);

	const value = useMemo(
		() => ( { showToast, dismissToast } ),
		[ showToast, dismissToast ]
	);

	return (
		<ToastContext.Provider value={ value }>
			{ children }
			<ToastShelf toasts={ toasts } onDismiss={ dismissToast } />
		</ToastContext.Provider>
	);
}

/**
 * Reads the toast API from context.
 *
 * @return {{showToast: Function, dismissToast: Function}} Raise a toast, and dismiss one by id.
 */
function useToast() {
	const context = useContext( ToastContext );

	if ( ! context ) {
		throw new Error( 'useToast must be used inside <ToastProvider>.' );
	}

	return context;
}

export { ToastProvider, useToast, ToastContext };
export default ToastProvider;
