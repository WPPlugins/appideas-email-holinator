import './PageHeader.css';

/**
 * A page-level heading and optional description block, reused across views.
 *
 * @param {Object} props               Component props.
 * @param {string} props.title         The page title.
 * @param {string} [props.description] Optional supporting description text.
 * @return {JSX.Element} The rendered header block.
 */
function PageHeader( { title, description } ) {
	return (
		<div className="aieh-page-header">
			{ /* The active tab already names the panel on screen, so the heading is kept for document structure only. */ }
			<h1 className="aieh-page-header__title visually-hidden">
				{ title }
			</h1>
			{ description && (
				<p className="aieh-page-header__description">{ description }</p>
			) }
		</div>
	);
}

export { PageHeader };
export default PageHeader;
