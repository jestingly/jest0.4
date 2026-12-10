//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/components/level/JestTile.js loaded' );

//-------------------------
// JestTile Class
//-------------------------
// Represents one tile instance placed in a level.
class JestTile extends JestGamepiece {
	// Orientation uses 32 angle steps and one reflection bit.
	static angles = 32;

	// Level position, in tile coordinates.
	x   = 0;        // [number] Horizontal tile position.
	y   = 0;        // [number] Vertical tile position.

	// Source tile position, in tileset coordinates.
	tx  = 0;        // [number] Horizontal source tile position.
	ty  = 0;        // [number] Vertical source tile position.
	ts  = 0;        // [number|string] Identifier for the tileset.

	// Tile orientation and level ordering data.
	o   = 0;        // [int] Orientation index from 0 through 63.
	z   = 0;        // [number] Logical depth or layer index.
	t   = 0;        // [number] Optional simulation or animation time.

	//---------------------------------
	// Constructor
	//---------------------------------
	// Construct a tile instance.
	// * client  - [object] Application client creating the object.
	// * options - [object] Initial tile properties.
	constructor( client, options={} ) {
		// Initialize the parent gamepiece.
		super( client );

		// Apply the provided values through the setters.
		this.setPosition( options.x ?? 0, options.y ?? 0 );
		this.setTileset(
			options.tx ?? 0,
			options.ty ?? 0,
			options.ts ?? 0
			);
		this.setOrientation( options.o ?? 0 );
		this.setZ( options.z ?? 0 );
		this.setT( options.t ?? 0 );

		// Mark the tile as constructed when the parent supports status tracking.
		if ( typeof this.jot==='function' )
			this.jot( 'status', 'constructed' );
	}

	//-------------------------
	// Position Methods
	//-------------------------
	// Set the tile's level position.
	// RETURNS: [object] This tile, allowing chained calls.
	// * x - [number] Horizontal position in tile coordinates.
	// * y - [number] Vertical position in tile coordinates.
	setPosition( x, y ) {
		this.x = Number( x );
		this.y = Number( y );
		return this;
	}

	// Return the tile's level position.
	// RETURNS: [object] Position as { x, y }.
	getPosition() {
		return { x: this.x, y: this.y };
	}

	// Set the tile's horizontal level position.
	// RETURNS: [object] This tile, allowing chained calls.
	// * x - [number] Horizontal position in tile coordinates.
	setX( x ) {
		this.x = Number( x );
		return this;
	}

	// Return the tile's horizontal level position.
	// RETURNS: [number] Horizontal position in tile coordinates.
	getX() {
		return this.x;
	}

	// Set the tile's vertical level position.
	// RETURNS: [object] This tile, allowing chained calls.
	// * y - [number] Vertical position in tile coordinates.
	setY( y ) {
		this.y = Number( y );
		return this;
	}

	// Return the tile's vertical level position.
	// RETURNS: [number] Vertical position in tile coordinates.
	getY() {
		return this.y;
	}

	//-------------------------
	// Tileset Methods
	//-------------------------
	// Set the source tile and its tileset identifier.
	// RETURNS: [object] This tile, allowing chained calls.
	// * x  - [number] Horizontal source position in tile coordinates.
	// * y  - [number] Vertical source position in tile coordinates.
	// * id - [number|string] Tileset identifier.
	setTileset( x, y, id=this.ts ) {
		this.tx = Number( x );
		this.ty = Number( y );
		this.ts = id;
		return this;
	}

	// Return the source tile and its tileset identifier.
	// RETURNS: [object] Tileset data as { x, y, id }.
	getTileset() {
		return {
			x:  this.tx,
			y:  this.ty,
			id: this.ts,
			};
	}

	// Set the horizontal source position in the tileset.
	// RETURNS: [object] This tile, allowing chained calls.
	// * x - [number] Horizontal source position in tile coordinates.
	setTilesetX( x ) {
		// Cast argument to numeric datatype.
		this.tx = Number( x );
		return this;
	}

	// Return the horizontal source position in the tileset.
	// RETURNS: [number] Horizontal source position in tile coordinates.
	getTilesetX() {
		return this.tx;
	}

	// Set the vertical source position in the tileset.
	// RETURNS: [object] This tile, allowing chained calls.
	// * y - [number] Vertical source position in tile coordinates.
	setTilesetY( y ) {
		// Cast argument to numeric datatype.
		this.ty = Number( y );
		return this;
	}

	// Return the vertical source position in the tileset.
	// RETURNS: [number] Vertical source position in tile coordinates.
	getTilesetY() {
		return this.ty;
	}

	// Set the tileset identifier.
	// RETURNS: [object] This tile, allowing chained calls.
	// * id - [number|string] Tileset identifier.
	setTilesetId( id ) {
		this.ts = id;
		return this;
	}

	// Return the tileset identifier.
	// RETURNS: [number|string] Tileset identifier.
	getTilesetId() {
		return this.ts;
	}

	//-------------------------
	// Orientation Methods
	//-------------------------
	// Set the orientation index.
	// RETURNS: [object] This tile, allowing chained calls.
	// * index - [int] Orientation index from 0 through 63.
	setOrientation( index ) {
		// Cast argument to numeric datatype.
		const value = Number( index );

		// Require an integer that the configured 64-character charset can encode.
		if ( !Number.isInteger(value) || value<0 || value>=JestTile.angles*2 )
			throw new RangeError(
				`Tile orientation must be an integer from 0 through ${JestTile.angles*2-1}.` );

		// Set the orientation.
		this.o = value;
		return this;
	}

	// Return the orientation index.
	// RETURNS: [int] Orientation index from 0 through 63.
	getOrientation() {
		return this.o;
	}

	// Return the orientation's rotation in degrees.
	// RETURNS: [number] Rotation from 0 up to, but not including, 360 degrees.
	getRotation() {
		const angleIndex = this.o % JestTile.angles;
		return angleIndex * (360/JestTile.angles);
	}

	// Return whether the orientation includes a reflection.
	// RETURNS: [boolean] `true` when the reflected orientation range is used.
	isReflected() {
		return this.o >= JestTile.angles;
	}

	// Set rotation and reflection together, normalizing the angle to one full turn.
	// RETURNS: [object] This tile, allowing chained calls.
	// * degrees   - [number] Rotation angle in degrees.
	// * reflected - [boolean] Whether the tile should be reflected.
	setTransform( degrees, reflected=this.isReflected() ) {
		// Cast argument to numeric datatype.
		const angle = Number( degrees );

		// Reject non-finite angle values before converting them to an index.
		if ( !Number.isFinite(angle) )
			throw new TypeError( 'Tile rotation must be a finite number.' );

		// Normalize negative and over-one-turn angles to the 0–360 range.
		const normalized = ((angle%360) + 360) % 360;
		const angleIndex = Math.round( normalized / (360/JestTile.angles) ) % JestTile.angles;
		const flipOffset = reflected ? JestTile.angles : 0;

		// Store the angle step and reflection bit in one charset-compatible index.
		return this.setOrientation( flipOffset+angleIndex );
	}

	//-------------------------
	// Depth and Time Methods
	//-------------------------
	// Set the tile's logical depth or layer index.
	// RETURNS: [object] This tile, allowing chained calls.
	// * z - [number] Logical depth or layer index.
	setZ( z ) {
		// Cast argument to numeric datatype.
		this.z = Number( z );
		return this;
	}

	// Return the tile's logical depth or layer index.
	// RETURNS: [number] Logical depth or layer index.
	getZ() {
		return this.z;
	}

	// Set the tile's optional simulation or animation time value.
	// RETURNS: [object] This tile, allowing chained calls.
	// * t - [number] Simulation or animation time value.
	setT( t ) {
		// Cast argument to numeric datatype.
		this.t = Number( t );
		return this;
	}

	// Return the tile's optional simulation or animation time value.
	// RETURNS: [number] Simulation or animation time value.
	getT() {
		return this.t;
	}

	//---------------------------------
	// Rotate Orientation
	//---------------------------------
	// Rotate this tile while preserving its reflection state.
	// RETURNS: [JestTile] This tile.
	// * degrees - [int] Quarter-turn angle: 90, 180, or 270.
	rotate( degrees ) {
		// Require a quarter-turn supported by the selection tool.
		if ( ![90,180,270,-90].includes(degrees) )
			throw new RangeError( `Unsupported tile rotation: ${degrees}` );

		// One quarter turn occupies eight of the 32 angle steps.
		const steps     = degrees / (360/JestTile.angles);

		// Keep the reflection bit and wrap only the rotation portion.
		const reflected = this.o >= JestTile.angles;
		const angle     = this.o % JestTile.angles;
		const next      = ((angle+steps) % JestTile.angles + JestTile.angles) % JestTile.angles;

		return this.setOrientation( (reflected ? JestTile.angles : 0) + next );
	}

	// Rotate a stored tile orientation without requiring a JestTile instance.
	// The level's current tilemap contains plain tile records.
	// RETURNS: [int] New orientation index from 0 through 63.
	static rotateOrientation( orientation=0, degrees=90 ) {
		// Validate the stored orientation and requested quarter turn.
		const value = Number( orientation );
		if ( !Number.isInteger(value) || value<0 || value>=JestTile.angles*2 )
			throw new RangeError( `Invalid tile orientation: ${orientation}` );

		if ( ![90,180,270,-90].includes(degrees) )
			throw new RangeError( `Unsupported tile rotation: ${degrees}` );

		// Preserve reflection while advancing the angular component.
		const reflected = value >= JestTile.angles;
		const angle  = value % JestTile.angles;
		const steps  = degrees / (360/JestTile.angles);
		const next   = ((angle+steps) % JestTile.angles + JestTile.angles) % JestTile.angles;

		return (reflected ? JestTile.angles : 0) + next;
	}

	//---------------------------------
	// Invert Tile Orientation
	//---------------------------------
	// Mirror a stored orientation across the requested screen axis.
	// Rotation is applied before reflection by the tile renderer.
	// RETURNS: [int] Orientation index from 0 through 63.
	// * orientation - [int] Existing orientation.
	// * axis        - [string] 'horizontal' or 'vertical'.
	static invertOrientation( orientation=0, axis='horizontal' ) {
		// Validate the existing orientation and mirror direction.
		const value = Number( orientation );
		if ( !Number.isInteger(value) || value<0 || value>=JestTile.angles*2 )
			throw new RangeError( `Invalid tile orientation: ${orientation}` );

		if ( !['horizontal','vertical'].includes(axis) )
			throw new RangeError( `Invalid tile inversion axis: ${axis}` );

		// Split the rotation from the reflection bit.
		const angle     = value % JestTile.angles;
		const reflected = value >= JestTile.angles;

		// A screen-space horizontal mirror negates the angle.
		// A vertical mirror negates it and adds a half turn.
		const halfTurn = JestTile.angles/2;
		const invertedAngle = axis==='horizontal' ? -angle : halfTurn-angle;

		// Wrap the angle and toggle reflection.
		const next =
			((invertedAngle % JestTile.angles) + JestTile.angles)
				% JestTile.angles;

		return (reflected ? 0 : JestTile.angles) + next;
	}

	// Mirror this particular JestTile instance.
	// RETURNS: [JestTile] This tile.
	invert( axis='horizontal' ) {
		// Update orientation through its existing validation method.
		return this.setOrientation( JestTile.invertOrientation(this.o,axis) );
	}

	//---------------------------------
	// Clone Tile
	//---------------------------------
	// Construct an independent instance of a tile.
	// Accepts both JestTile instances and stored tile records.
	// RETURNS: [JestTile] Newly constructed tile.
	// * client - [object] Application client.
	// * tile   - [JestTile|object] Source tile.
	static clone( client, tile ) {
		// Preserve empty cells in sparse tile matrices.
		if ( tile==null ) return null;

		// Construct a genuine tile with its existing properties.
		return new JestTile( client, {
			x  : tile?.x || 0,
			y  : tile?.y || 0,
			tx : tile?.tx || 0,
			ty : tile?.ty || 0,
			ts : tile?.ts || 0,
			o  : tile?.o || 0,
			z  : tile?.z || 0,
			t  : tile?.t || 0
			});
	}

	//---------------------------------
	// Clone Tile Matrix
	//---------------------------------
	// Construct an independent matrix of JestTile instances.
	// RETURNS: [array] Two-dimensional tile matrix.
	// * client - [object] Application client.
	// * matrix - [array] Source tile matrix.
	static cloneMatrix( client, matrix ) {
		// Preserve an absent matrix.
		if ( matrix==null ) return null;
		// Construct an independent instance for every occupied cell.
		return matrix.map(
			row => row.map( tile=>JestTile.clone(client,tile) )
			);
	}

	//---------------------------------
	// Serialize Tile
	//---------------------------------
	// Return only the persistent properties of the tile.
	// Exclude application references and runtime objects
	// to prevent cyclic references during serialization.
	// RETURNS: [object] Serializable tile properties.
	toJSON() {
		return {
			x  : this.x,
			y  : this.y,
			tx : this.tx,
			ty : this.ty,
			ts : this.ts,
			o  : this.o,
			z  : this.z,
			t  : this.t
			};
	}
}
