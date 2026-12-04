//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/components/draw/JestMatrix.js loaded' );

//-----------------------------
// JestMatrix Class
//-----------------------------
// A matrix class for accessing grid-based graticulated propert(ies).
class JestMatrix extends JestGamepiece {
	// Movement propert(ies)
	id        = null;        // [string] Value of item / element id.
	anchor    = null;        // [object] Anchor for matrix handling.

	//--------------------------------
	// Constructor
	//--------------------------------
	// Construct the [object].
	// RETURNS: [void].
	// * client - client [object] that this piece belongs to.
	constructor( client ) {
		super( client ); // call parent constructor
		//---------------------------------
		// Create Anchor [object]
		//---------------------------------
		// Create an anchor [object] for moving & size specifications
		const anchor = new Anchor();    // create central anchor
		anchor.move( 0, 0 );            // move anchor to default position
		this.anchor  = anchor;          // store anchor as property
	}

	//--------------------------------
	// Identification Method(s)
	//--------------------------------
	// Set object unique id.
	// RETURNS: [bool] `true` if success, else `false` if fail.
	// * val - [str] value of new id value.
	setId( val ) {
		// Validate argument(s).
		if ( val==='' ) return false;
		// Set property value.
		this.id	= val;
		// Emit event(s).
		this.emit( 'update-id', null, val );
		return true; // success
	}

	// Get object unique id.
	// RETURNS: [str] unique id.
	getId() { return this.id; }
}
