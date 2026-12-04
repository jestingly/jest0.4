//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/clients/plugins/creator/jest/parsers/level/board.plugin.js loaded' );

//-----------------------------
// BOARD Block Plugin
//-----------------------------
(function( window ) {
	// Define the plugin [object]
	var type	= 'keyword';
	var subtype	= 'BOARD';

	// Plugin definition
	var plugin	= {
		// Initialize the plugin.
		init: function( parser ) {
			/*// Get the client from parser.
			const client	= parser.client;
			if ( !client.is('tiler') ) return; // for tiler app
			// Register a pre-save event (level "save" file event) for preloading save data.
			client.cabinet.register(
				'presave', 'levelCloudMetaData',
				( file ) => {
					// Queue the file's level's meta cloud data to save.
					const meta	=  file.context?.meta || {};
					file.enqueue( 'cloud', meta );
				});*/
		},

		// Extend the client class.
		extend: function( Klass, proto ) {
			//--------------------------------
            // Decode one BOARD record.
			//--------------------------------
			// Decode one BOARD line using the selected version's tile stride.
			// RETURNS: [object] Row index and decoded tile array.
            proto.decodeBoard = function( line, version=this.activeVersion ) {
				//--------------------------------
				// Version Sanity Check
				//--------------------------------
				// Resolve a signature or definition to one registered format.
				const format = this.constructor.getVersion( version );
				if ( !format )
					throw new Error( 'BOARD has no registered level version.' );

				// Separate the BOARD header from its tile data.
				const tokens = line.trim().split(/\s+/);
				if ( tokens[0]!=='BOARD' || tokens.length<6 )
					throw new Error( `Invalid BOARD line: ${line}` );

				// Denote each token as a parsed variable.
                const rowIndex  = Number( tokens[2] );
                const width     = Number( tokens[3] );
                const tileData  = tokens.slice(5).join('');
				const grid      = this.client.config.levelGrid;
				const stride    = format.tileStride;
				const empty     = format.getEmptyTileCode();

				//--------------------------------
				// Validate Board Dimensions
				//--------------------------------
				// Check the board geometry before slicing tile codes.
                if ( !Number.isInteger(rowIndex) ||
                     rowIndex<0 || rowIndex>=grid ||
                     width!==grid ||
                     tileData.length!==width*stride )
                    throw new Error( `Invalid BOARD dimensions: ${line}` );

				//--------------------------------
				// Iterate & Tile & Validate Encoding
				//--------------------------------
                // Validate two-character codes.
                for ( let j=0; j<tileData.length; j+=stride ) {
					// Preserve the version's empty-tile marker.
					const code = tileData.slice( j, j+stride );
					if ( code===empty ) continue;

					// Every character in a nonempty record must be valid.
					if ( code.length!==stride ||
						 [...code].some(char=>!this.charset.includes(char)) )
						throw new Error( `Invalid tile code: ${code}` );
                }

				// Decode the row and return its map coordinates.
                const tiles = this.parseBoardRow( tileData, width, version );
                return { rowIndex, tiles };
            };

			//--------------------------------
            // Encode BOARD rows.
			//--------------------------------
			// Encode a 2D board map of tile row(s) into row string(s).
			// * board   - [array<array>] Tilemap data to encode into file string data.
			// * version - [string] File version controlling record width.
            proto.encodeBoard = function( board, version ) {
				//--------------------------------
				// Version Sanity Check
				//--------------------------------
				// Resolve the format before encoding individual rows.
				const format = this.constructor.getVersion( version );
				if ( !format )
					throw new Error( 'BOARD has no registered level version.' );

				//--------------------------------
				// Validate Board & Dimensions
				//--------------------------------
				// Get square level grid dimensions [int] e.g. WxH in tiles.
				const grid	= this.client.config.levelGrid; // level dimensions
				// Validate data.
                if ( !Array.isArray(board) || board.length!==grid )
                    throw new Error( 'Invalid BOARD height.' );


				//--------------------------------
				// Encode Lines of Tiles
				//--------------------------------
				// Begin [array] of lines.
				const lines	= [];
				// Iterate each row & encode its line of tiles.
				for ( let y=0; y<grid; y++ ) {
					// Encode one row with this format's tile rules.
					const tileData = this.encodeBoardRow( board[y], format );
					lines.push( `BOARD 0 ${y} ${grid} 0 ${tileData}` );
				}

				// Return modified lines of output.
				return lines; // [array] of parsed lines
            };

			//-------------------------
			// Tile Encoding/Decoding
			//-------------------------
			// Encodes a tile (x, y) into a 2-character base-64 tile code.
			// RETURNS: [str] Encoded 2-character tile code.
			// * xTile	- [int] Value of tile x on tileset.
			// * yTile	- [int] Value of tile y on tileset.
			proto.encodeTile = function( xTile, yTile ) {
				// Determine which block this tile belongs to
				const block		= Math.floor( xTile/this.tileWrap );	// 16-column block
				const localX	= xTile % this.tileWrap;				// X coordinate within the block
				// Compute the scan-line index within the block (row-major order)
				const offset	= (yTile*this.tileWrap) + localX;		// Tile's position in the block
				// Compute the final global index in scan-line format
				const index		= (block*this.tileBlock) + offset;		// Global tile index
				// Convert to base-64 encoding
				const char1		= this.charset[ Math.floor(index/64) ];
				const char2		= this.charset[ index%64 ];
				// Return the encoded 2-character tile code
				return char1 + char2;
			}

			// Decodes a 2-character tile code into a tile index.
			// RETURNS: [int] The decoded tile index.
			// * tileCode	- [string] 2-character tile code.
			proto.decodeTile = function( code ) {
				// Decode the 12-bit number (0-4095)
				const index		= this.charset.indexOf(code[0]) * 64 + this.charset.indexOf(code[1]);
				// There are 512 tiles per block (16 columns x 32 rows)
				const block		= Math.floor( index/this.tileBlock );	// determine which block chunk the tile is in
				const offset	= index % this.tileBlock;				// remainder of blockwrap = index in new block
				// Within a block, tiles are laid out row-major (left-to-right, then next row)
				const xTile		= (offset%this.tileWrap) + (block*this.tileWrap); // x increases across blocks
				const yTile		= Math.floor( offset/this.tileWrap );
				// Return tile data
				return { ts:0, tx: xTile, ty: yTile, c: code };
			}

			//-------------------------
			// Board Row Encoding/Decoding
			//-------------------------
			// Decode one row of tile records.
			// RETURNS: [array] Tile records or null cells.
			// * dataString - [string] Concatenated tile records.
			// * width      - [int] Number of cells in the row.
			// * version    - [string] File version controlling record width.
			proto.parseBoardRow = function( dataString, width, version ) {
				//--------------------------------
				// Version Sanity Check
				//--------------------------------
				// Resolve the format before encoding individual rows.
				const format = this.constructor.getVersion( version );
				if ( !format )
					throw new Error( 'BOARD has no registered level version.' );

				//--------------------------------
				// Validate Board Dimensions
				//--------------------------------
				// Resolve the record width and empty-cell marker.
				const stride = format.tileStride;
				const empty  = format.getEmptyTileCode();
				const expectedLength = width*stride;

				// Reject truncated tile data.
				if ( dataString.length!==expectedLength )
					throw new Error(
						`Board row tile data length invalid. Expected ${expectedLength}, got ${dataString.length}`
						);

				//--------------------------------
				// Decode Tiles
				//--------------------------------
				// Decode each record into its tile or transparent cell.
				const rowTiles = [];
				for ( let i=0; i<expectedLength; i+=stride ) {
					// Slice exactly one record.
					const code = dataString.slice( i, i+stride );

					// Preserve transparent cells.
					if ( code===empty ) {
						rowTiles.push( null );
						continue; // skip
					}

					// The first two characters identify the source tile.
					const tile = this.decodeTile( code.slice(0,2) );

					// A third character stores orientation when supported.
					tile.o = stride>2 ? this.charset.indexOf(code[2]) : 0;
					if ( tile.o<0 || tile.o>=64 )
						throw new Error( `Invalid tile orientation: ${code[2]}` );

					rowTiles.push( tile );
				}

				//--------------------------------
				// Finish & Return
				//--------------------------------
				// Return the decoded row.
				return rowTiles;
			}

			// Encodes a single row of tile objects into `.nw` tile data.
			// RETURNS: [string] Concatenated 2-character tile codes.
			// * rowTiles - [array<object>] Array of tile objects { ts, tx, ty }.
			// * version  - [string] File version controlling record width.
			proto.encodeBoardRow = function( rowTiles, version ) {
				//--------------------------------
				// Version Sanity Check
				//--------------------------------
				// Resolve the format before encoding individual rows.
				const format = this.constructor.getVersion( version );
				if ( !format )
					throw new Error( 'BOARD has no registered level version.' );

				//--------------------------------
				// Validate Board Dimensions
				//--------------------------------
				// Validate input row length.
				const grid   = this.client.config.levelGrid;
				if ( !Array.isArray(rowTiles) || rowTiles.length!==grid )
					throw new Error( `Invalid row length. Expected ${grid}, got ${rowTiles.length}` );

				// Use the exact empty marker defined by this version.
				const empty  = format.getEmptyTileCode();
				let tileData = '';

				//--------------------------------
				// Encode Tiles
				//--------------------------------
				// Serialize the source tile and optional orientation.
				for ( const tile of rowTiles ) {
					// Empty cells occupy a whole tile record.
					if ( tile===null ) {
						tileData += empty;
						continue; // skip
					}

					// Existing BOARD formats store only tileset zero.
					if ( tile.ts!==0 )
						console.warn(
							`encodeBoardRow: Tile with ts=${tile.ts} detected; this board encoding does not store tileset IDs.`
							);

					// Write the source tile's two-character code.
					tileData += this.encodeTile( tile.tx, tile.ty );

					// Formats with a third character also store orientation.
					if ( format.tileStride>2 ) {
						const orientation = tile.o ?? 0;
						if ( !Number.isInteger(orientation) || orientation<0 || orientation>=64 )
							throw new RangeError( `Invalid tile orientation index: ${orientation}` );
						tileData += this.charset[orientation];
					}
				}

				//--------------------------------
				// Finish & Return
				//--------------------------------
				// Return the row string.
				return tileData;
			}

			//--------------------------------
			// Decoder: Parse legacy standalone BOARD rows.
			//--------------------------------
            Klass.registerKeywordParser(
                subtype,
                function( ctx, lines, i, result ) {
					//--------------------------------
					// Set Version Format
					//--------------------------------
					// The parser has already checked keyword support.
					const format = ctx.activeVersion;

					//--------------------------------
					// Decode Line As Board
					//--------------------------------
					// Decode the [array] of lines into a level board.
					const { rowIndex, tiles } = ctx.decodeBoard( lines[i], format );
					// If output hasn't created board row [array], create it.
                    if ( !result.board ) result.board = [];
					// Prevent duplicate row indices.
                    if ( result.board[rowIndex] )
                        throw new Error( `Duplicate BOARD row ${rowIndex}` );

					//--------------------------------
					// Push Into Output & Return
					//--------------------------------
					// Add row of decoded tiles @ index to board rows.
                    result.board[rowIndex] = tiles;
					return i+1; // increment & return
                });

			//--------------------------------
			// Encoder: Write legacy BOARD rows.
			//--------------------------------
            Klass.registerKeywordEncoder(
                subtype,
                function( ctx, board, version ) {
					//--------------------------------
					// Validate Version
					//--------------------------------
					// Must be a GLEVNW01 *.NW level file.
                    if ( version!=='GLEVNW01' ) return [];
					// Return encoded board.
                    return ctx.encodeBoard( board );
                });
		}
	};

	// register with JestParserLevel class
	if ( typeof window.JestParserLevel?.use==='function' )
		window.JestParserLevel.use( type, plugin );
	else console.error( 'board.plugin.js load error: JestParserLevel.use() not found' );
})( window );
