//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/clients/plugins/creator/jest/parsers/level/note.plugin.js loaded' );

//-----------------------------
// Note Block Plugin
//-----------------------------
// JSON parser plugin.
(function( window ) {
	// Define the plugin [object]
	var type    = 'keyword';
	var subtype = 'NOTE';

	// Plugin definition
	var plugin  = {
		// Initialize the plugin.
		init: function( parser ) {
			// Get the client from parser.
			const client = parser.client;
			if ( !client.is('tiler') ) return; // for tiler app

			//--------------------------------
			// Register Note Save Event
			//--------------------------------
			// Queue all entity notes for level serialization.
			client.cabinet.register(
				'presave', 'levelEntitiesCuratorNoteItems',
				( file ) => {
					// Get the Entities curator.
					const curator  = client.toolbox.tools.entities.curators.primary;
					// Get note objects belonging to active level.
					const noteObjs = curator.getVisibleObjects( 'note' );
					// Queue notes for serialization.
					file.enqueue( 'note', noteObjs );
				});
		},

		// Extend the client class.
		extend: function( Klass, proto ) {
			//-------------------------
			// Note Parsing (Decoding)
			//-------------------------
			Klass.registerKeywordParser(
				subtype,
				function( ctx, lines, i, result ) {
					const tokens = lines[i].trim().split( /\s+/ );
					if ( tokens.length<4 ) {
						console.warn( `${subtype} parse error: Invalid note header: ${lines[i]}` );
						return i + 1;
					}

					// Parse coordinates explicitly as numbers.
					const x     = Number( tokens[1] );
					const y     = Number( tokens[2] );
					const color = tokens[3];
					i++;

					const codeLines = [];
					while ( i<lines.length && lines[i].trim()!==`${subtype}END` )
						codeLines.push( lines[i++] );
					if ( i<lines.length && lines[i].trim()===`${subtype}END` ) i++;

					const key = subtype.toLowerCase(); // "note"
					if ( !result[key] ) result[key] = [];
					result[key].push({
						x     : x,
						y     : y,
						color : color,
						body  : codeLines.join('\n')
						});

					return i;
				});

			//-------------------------
			// Encode Note Block
			//-------------------------
			Klass.registerKeywordEncoder(
				subtype,
				function( ctx, notes=[] ) {
					const lines	= [];

					//--------------------------------
					// Serialize Note Objects
					//--------------------------------
					// Iterate each note and encode it.
					for ( const item of notes ) {
						// Access curator object data.
						const note  = item.data ?? item;
						// Normalize the note coordinates into numeric values.
						const x     = Number( note.x );
						const y     = Number( note.y );
						const color = note.color;

						// Serialize the note header using fixed token positions.
						lines.push( `NOTE ${x} ${y} ${color}` );

						//--------------------------------
						// Serialize Note Script
						//--------------------------------
						// Get body contents.
						const code = note.body ?? '';
						// Write each body line.
						if ( code )
							lines.push( ...code.split(/\r?\n/) );
						// Close note block.
						lines.push( 'NOTEEND' );
					}

					return lines;
				}
			);
		}
	};

	// Register plugin with JestParserLevel
	if ( typeof window.JestParserLevel?.use==='function' )
		window.JestParserLevel.use( type, plugin );
	else console.error( 'note.plugin.js load error: JestParserLevel.use() not found' );
})( window );
