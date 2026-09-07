const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );
const {
	defaultRequestToExternal,
	defaultRequestToHandle,
} = require( '@wordpress/dependency-extraction-webpack-plugin/lib/util' );
const prefixSelector = require( 'postcss-prefix-selector' );
const path = require( 'path' );

const WP_SCRIPTS_CONFIG = require.resolve(
	'@wordpress/scripts/config/webpack.config'
);

// The admin screen is a standard wp-admin page, so window.React and
// window.ReactDOM are never guaranteed to already be enqueued there. Bundle
// React, ReactDOM, the JSX runtime, and react-router-dom directly into
// admin.js so the app is self-contained. All other @wordpress packages
// remain externals via the default DependencyExtractionWebpackPlugin behaviour.
const BUNDLED_PACKAGES = new Set( [
	'react',
	'react-dom',
	'react-dom/client',
	'react/jsx-runtime',
	'react/jsx-dev-runtime',
	'react-router-dom',
] );

// Bootstrap ships unscoped `html`, `body`, and `:root` rules. Left alone they
// would restyle the whole of wp-admin, so every selector the SPA bundle emits
// is rewritten to live under its mount point.
const APP_SCOPE = '#aieh-admin-app';

// The toolbar bundle is scoped just as tightly, and for a sharper reason:
// wp-admin's own admin-bar.css opens with `#wpadminbar *`, which resets the
// height, width, margin, padding, position and border-radius of every element
// inside the toolbar. A plain class selector loses to it on specificity, so
// anything the toolbar renders has to carry that id to be styled at all.
const ADMIN_BAR_SCOPE = '#wpadminbar';

const ROOT_SELECTORS = [ ':root', 'html', 'body', ':host' ];

/**
 * Loads a private copy of the wp-scripts default config.
 *
 * The two bundles are separate compilers with separate plugin instances: a
 * webpack plugin is stateful, and one instance driving two compilations is not
 * a supported thing to ask of it. Dropping the module from the require cache is
 * what makes the second `require` build a fresh set rather than hand back the
 * first.
 *
 * @return {Object} A wp-scripts webpack config nothing else holds a reference to.
 */
function loadDefaultConfig() {
	for ( const cached of Object.keys( require.cache ) ) {
		if ( cached.includes( '@wordpress/scripts/config' ) ) {
			delete require.cache[ cached ];
		}
	}

	return require( WP_SCRIPTS_CONFIG );
}

/**
 * Builds a DependencyExtractionWebpackPlugin that leaves the bundled packages alone.
 *
 * @return {Object} A plugin instance for one compiler.
 */
function bundlingExtractionPlugin() {
	return new DependencyExtractionWebpackPlugin( {
		requestToExternal( request ) {
			if ( BUNDLED_PACKAGES.has( request ) ) {
				// false → not undefined, so the default cascade is skipped,
				// and the plugin does not emit an external for this module.
				return false;
			}
			return defaultRequestToExternal( request );
		},
		requestToHandle( request ) {
			if ( BUNDLED_PACKAGES.has( request ) ) {
				return false;
			}
			return defaultRequestToHandle( request );
		},
	} );
}

/**
 * Rewrites one CSS selector so it applies only inside a given scope.
 *
 * @param {string} prefix   The scoping selector.
 * @param {string} selector The original selector.
 * @param {string} prefixed The selector with the prefix already prepended.
 * @return {string} The selector to emit.
 */
function scopeSelector( prefix, selector, prefixed ) {
	// Document-level selectors become the container itself, so Bootstrap's
	// custom properties and base typography land on the app rather than the page.
	return ROOT_SELECTORS.includes( selector ) ? prefix : prefixed;
}

/**
 * Appends the scoping PostCSS plugin to a webpack rule's postcss-loader.
 *
 * @param {string} scope The selector every emitted rule is nested under.
 * @return {Function} A mapper over the wp-scripts default module rules.
 */
function scopeCssTo( scope ) {
	return ( rule ) => {
		if ( ! Array.isArray( rule.use ) ) {
			return rule;
		}

		return {
			...rule,
			use: rule.use.map( ( entry ) => {
				if (
					'object' !== typeof entry ||
					! entry.loader ||
					! entry.loader.includes( 'postcss-loader' )
				) {
					return entry;
				}

				return {
					...entry,
					options: {
						...entry.options,
						postcssOptions: {
							...entry.options.postcssOptions,
							plugins: [
								...entry.options.postcssOptions.plugins,
								prefixSelector( {
									prefix: scope,
									transform: scopeSelector,
								} ),
							],
						},
					},
				};
			} ),
		};
	};
}

/**
 * Builds one compiler config: an entry, an output name, and a CSS scope.
 *
 * @param {Object} options       Bundle definition.
 * @param {string} options.name  Entry name; also the emitted file's basename.
 * @param {string} options.entry Entry module, relative to this file.
 * @param {string} options.scope The selector every rule in this bundle is nested under.
 * @return {Object} A webpack configuration.
 */
function bundle( { name, entry, scope } ) {
	const defaultConfig = loadDefaultConfig();

	return {
		...defaultConfig,
		name,
		entry: {
			[ name ]: path.resolve( __dirname, entry ),
		},
		output: {
			...defaultConfig.output,
			path: path.resolve( __dirname, 'dist' ),
			filename: '[name].js',
			// Both compilers write into the same directory, and each emits a
			// fixed set of filenames — so cleaning would only mean whichever
			// finished second deleting the other's work.
			clean: false,
		},
		resolve: {
			...defaultConfig.resolve,
			extensions: [ '.js', '.jsx', '.json' ],
			// AppShell imports the product mark straight from ../../../../assets/icons/,
			// outside app/ entirely — the plugin's one copy of the artwork, per
			// README-DEV.md. A bare `modules: ['node_modules']` walks up from the
			// *importing* file, which never reaches app/node_modules from there; an
			// absolute entry finds it regardless of where the import originates.
			modules: [
				path.resolve( __dirname, 'node_modules' ),
				'node_modules',
			],
		},
		module: {
			...defaultConfig.module,
			rules: defaultConfig.module.rules.map( scopeCssTo( scope ) ),
		},
		plugins: defaultConfig.plugins
			.filter(
				( plugin ) =>
					plugin.constructor.name !==
					'DependencyExtractionWebpackPlugin'
			)
			.concat( bundlingExtractionPlugin() ),
	};
}

module.exports = [
	bundle( {
		name: 'admin',
		entry: 'src/index.jsx',
		scope: APP_SCOPE,
	} ),
	bundle( {
		name: 'adminbar',
		entry: 'src/adminbar/index.js',
		scope: ADMIN_BAR_SCOPE,
	} ),
];
