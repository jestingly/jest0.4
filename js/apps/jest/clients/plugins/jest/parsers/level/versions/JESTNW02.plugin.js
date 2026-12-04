//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/clients/plugins/creator/jest/parsers/level/versions/JESTNW02.plugin.js loaded' );

//-----------------------------
// JESTNW02 Version Plugin
//-----------------------------
(function( window ) {
	// Define the plugin [object]
	var type	= 'version';
	var subtype	= 'JESTNW02';

	// Plugin definition
	var plugin	= {
		// Initialize the plugin.
		init: function( parser ) { },

		// Extend the client class.
		extend: function( Klass, proto ) {
			//--------------------------------
			// Encoder: Write legacy BOARD rows.
			//--------------------------------
            Klass.registerVersion(
				new JestLevelVersion({
					signature  : 'JESTNW02',
					boardMode  : 'layers',
					tileStride : 2
					}));
		}
	};

	// register with JestParserLevel class
	if ( typeof window.JestParserLevel?.use==='function' )
		window.JestParserLevel.use( type, plugin );
	else console.error( 'JESTNW02.plugin.js load error: JestParserLevel.use() not found' );
})( window );
