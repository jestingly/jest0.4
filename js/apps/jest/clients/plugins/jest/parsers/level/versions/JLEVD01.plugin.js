//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/clients/plugins/creator/jest/parsers/level/versions/JLEVD01.plugin.js loaded' );

//-----------------------------
// JLEVD01 Version Plugin
//-----------------------------
(function( window ) {
	// Define the plugin [object]
	var type	= 'version';
	var subtype	= 'JLEVD01';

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
					signature  : 'JLEVD01',
					boardMode  : 'layers',
					tileStride : 3,
					defaultFor : 'layers'
					}));
		}
	};

	// register with JestParserLevel class
	if ( typeof window.JestParserLevel?.use==='function' )
		window.JestParserLevel.use( type, plugin );
	else console.error( 'JLEVD01.plugin.js load error: JestParserLevel.use() not found' );
})( window );
