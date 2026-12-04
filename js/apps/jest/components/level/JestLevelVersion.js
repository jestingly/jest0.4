//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/components/level/JestLevelVersion.js loaded' );

//-------------------------
// JestLevelVersion Class
//-------------------------
// Describes one serialized level format.
// This class does not represent a loaded or editable JestLevel.
class JestLevelVersion {
	//-------------------------
	// Constructor
	//-------------------------
	// Store the rules used to recognize, parse, and write this format.
	// * signature  - [string] First line of the level file.
	// * boardMode  - [string] 'standalone' or 'layers'.
	// * tileStride - [int] Number of characters stored per tile.
	// * defaultFor - [string|null] Default for 'board' or 'layers'.
	// * keywords   - [array|null] Optional restriction on other keywords.
	constructor( { signature, boardMode, tileStride, defaultFor=null, keywords=null }={} ) {
		// Reject malformed format definitions when they are registered.
		if ( !signature || !['standalone','layers'].includes(boardMode) )
			throw new Error( 'Invalid level version definition.' );

		if ( !Number.isInteger(tileStride) || tileStride<2 )
			throw new Error( `Invalid tile stride for ${signature}.` );

		// Store the format's identity and structural rules.
		this.signature  = signature;
		this.boardMode  = boardMode;
		this.tileStride = tileStride;
		this.defaultFor = defaultFor;
		this.keywords   = keywords ? new Set(keywords) : null;
	}

	//-------------------------
	// Keyword Support
	//-------------------------
	// Decide whether a top-level keyword belongs to this format.
	// BOARD records inside a LAYER are handled by the LAYER parser.
	// RETURNS: [boolean] Whether this keyword is permitted.
	supportsKeyword( keyword ) {
		// Only standalone formats accept top-level BOARD records.
		if ( keyword==='BOARD' )
			return this.boardMode==='standalone';

		// Only layered formats accept LAYER blocks.
		if ( keyword==='LAYER' )
			return this.boardMode==='layers';

		// Preserve shared keywords unless this version restricts them.
		return this.keywords===null || this.keywords.has(keyword);
	}

	//-------------------------
	// Tile Encoding Rules
	//-------------------------
	// Return the marker occupying one empty tile record.
	// RETURNS: [string] Marker matching this format's tile stride.
	getEmptyTileCode() {
		return '.'.repeat( this.tileStride );
	}

	//-------------------------
	// Parsed Data Validation
	//-------------------------
	// Check that the format's required board structure exists.
	// RETURNS: [boolean] Whether the supplied result is complete.
	// * result - [object] Parsed level data.
	// * grid   - [int] Expected number of board rows and columns.
	validate( result, grid ) {
		// A standalone level requires one complete BOARD.
		if ( this.boardMode==='standalone' )
			return this.validateBoard( result.board, grid );

		// A layered level requires at least one complete LAYER.
		if ( !Array.isArray(result.layers) || result.layers.length===0 )
			return false; // abort

		// Check every layer's board, including missing row indices.
		return result.layers.every( layer=>this.validateBoard(layer.board,grid) );
	}

	// Check every row and column of one board.
	// RETURNS: [boolean] Whether the board is complete.
	validateBoard( board, grid ) {
		// Reject a missing, short, or sparse board.
		if ( !Array.isArray(board) || board.length!==grid )
			return false;

		// Require the expected number of tiles in every row.
		return Array.from( { length:grid }, (_,y) => board[y] )
				.every( row => Array.isArray(row) && row.length===grid );
	}
}

// Make the version definition available to its plugins.
window.JestLevelVersion = JestLevelVersion;
