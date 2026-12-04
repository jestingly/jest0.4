//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/components/parse/JestParserLevel.js loaded' );

//-------------------------
// NWFileParser Class
//-------------------------
// Parses Graal game `.nw` map files.
class JestParserLevel extends JestGamepiece {
	// Static class properties
	static keywords        = new Set();
	static keywordParsers  = {};  // { keywordName : (ctx, lineArray, indexRef, resultObj) => newIndex }
	static keywordEncoders = {};  // { keywordName : (ctx, dataObjArray) => stringLines[] }
	// The format currently being parsed.
	static versions = new Map();  // [map] of all recognized level file format(s)
	activeVersion   = null;       // [string] value of current version
	// Tileset scanline reading / handling definition(s)
	charset         = null;       // [string] Default tile decoding order.
	tileWrap        = 16;         // after 16 tiles, the indices wrap
	tileBlock       = null;       // how many tiles in the wrapping block
	tilesetWidth    = 2048;       // width of tileset in pixels
	tilesetHeight   = 512;        // height of tileset in pixels
	tilesetRows     = null;       // 128 tiles per row
	tilesetColumns  = null;       // 32 tiles per column
	totalTiles      = null;       // 4096 total tiles

	//-------------------------
	// Constructor
	//-------------------------
	// Initializes the parser.
	// RETURNS: [void] Nothing.
	// * client    - client [object] that this piece belongs to.
	// * options   - [object] Optional configuration parameters.
	//   tileOrder - [string] Custom tile decoding order.
	constructor( client, options={} ) {
		super( client ); // call parent constructor
		// Accept custom tileOrder parse algorithm
		if ( options.tileOrder )
			this.charset	 = options.tileOrder;
		else {
			// Determine parse order
			this.charset	 = '';
			this.charset	+= 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
			this.charset	+= 'abcdefghijklmnopqrstuvwxyz';
			this.charset	+= '0123456789';
			this.charset	+= '+';
			this.charset	+= '/';
		}
		// Instantiate calculations
		const units = this.client.config.tileGrid; // get tile WxH
		this.tilesetColumns	= this.tilesetWidth / units;				// 128 tile columns
		this.tilesetRows	= this.tilesetHeight / units;				// 32 tile rows
		this.totalTiles		= this.tilesetRows * this.tilesetColumns;	// 4096 total tiles
		this.tileBlock		= this.tilesetRows * this.tileWrap;			// 512 tiles per block
	}

	// Setup the parser (use async).
	async setup() {
		// Initialize both kinds of parser plugin.
		await JestParserLevel.initPlugins( 'version', this );
		await JestParserLevel.initPlugins( 'keyword', this );
	}

	//-------------------------
	// Static Plugin Method(s)
	//-------------------------
	// Register the level block keyword for decoding level blocks.
	static registerKeywordParser( keyword, parserFn ) {
		this.keywords.add( keyword );
		this.keywordParsers[keyword] = parserFn;
	}

	// Register the level block keyword for encoding level blocks.
	static registerKeywordEncoder( keyword, encoderFn ) {
		this.keywordEncoders[keyword] = encoderFn;
	}

	//-------------------------
	// Version Registration
	//-------------------------
	// Register a format definition under its file signature.
	// RETURNS: [JestLevelVersion] Registered definition.
	static registerVersion( version ) {
		// Require a real format definition.
		if ( !(version instanceof JestLevelVersion) )
			throw new TypeError( 'Expected a JestLevelVersion.' );

		// Prevent one plugin from silently replacing another format.
		if ( this.versions.has(version.signature) )
			throw new Error( `Duplicate level version: ${version.signature}` );

		// Store the definition for parsing and encoding.
		this.versions.set( version.signature, version );
		return version;
	}

	// Resolve either a signature or an already resolved definition.
	// RETURNS: [JestLevelVersion|null] Matching format.
	static getVersion( value ) {
		// Accept a definition passed down from another parser method.
		if ( value instanceof JestLevelVersion ) return value;
		// Resolve a file signature through the registry.
		return this.versions.get(value) ?? null;
	}

	// Choose the registered default for the supplied data shape.
	// RETURNS: [JestLevelVersion|null] Default format.
	static getDefaultVersion( data ) {
		// A layers property selects the registered layered default.
		const kind = data.layers!=null ? 'layers' : 'board';
		// Find the plugin that declares itself the default.
		return [...this.versions.values()].find( version => version.defaultFor===kind ) ?? null;
	}

	//-------------------------
	// NW File Parsing
	//-------------------------
	// Parses the provided `.nw` file content.
	// RETURNS: [boolean] `true` on success else `false` on fail.
	// * fileContent	- [string] The raw text content of the `.nw` file.
	parse( { data: fileContent } ) {
		//-------------------------
		// Begin Line Split + Return Result
		//-------------------------
		// Begin declarations
		const lines  = fileContent.split( /\r?\n/ ); // Normalize line breaks.
		const result = { version: null };
		// Declare reusable counter variable
		let i = 0;

		//-------------------------
		// Validate File Signature
		//-------------------------
		// Skip whitespace before the file signature.
		while ( i<lines.length && lines[i].trim()==='' ) i++;

		// Resolve the signature through registered versions.
		const signature = i<lines.length ? lines[i].trim() : '';
		const format    = this.constructor.getVersion( signature );

		// Reject files whose version plugin has not registered.
		if ( !format ) {
			console.warn( `Invalid or unsupported level file signature: ${signature}` );
			return false; // abort
		}

		// Keep the existing string in results for file consumers.
		result.version = format.signature;

		// Let keyword parsers access the active format definition.
		this.activeVersion = format;
		i++; // iterate next line

		//-------------------------
		// Parse Map Contents
		//-------------------------
		while ( i<lines.length ) {
			let line = lines[i].trim();
			let decode;   // declare temp vars
			if ( line==='' ) {
				i++;      // next line
				continue; // skip
			}

			//-------------------------
			// PLUGIN Block Parsing
			//-------------------------
			// Identify this line's top-level keyword.
			const keyword = line.split(/\s+/)[0];

			// Find its registered keyword parser.
			if ( this.constructor.keywords.has(keyword) ) {
				// Enforce the structural rules declared by the version.
				if ( !format.supportsKeyword(keyword) )
					throw new Error( `${keyword} is not valid in ${format.signature}.` );

				// Parse the block and advance to its next line.
				const fn = this.constructor.keywordParsers[keyword];
				if ( typeof fn==='function' ) {
					i = fn( this, lines, i, result ) ?? (i+1);
					continue; // skip
				}
			}

			// Unrecognized lines are skipped.
			i++;
		} // end while loop

		//--------------------------------
		// Final File Version Data Validation
		//--------------------------------
		// Let the version definition validate its required structure.
		if ( !format.validate(result,this.client.config.levelGrid) ) {
			console.warn( `Incomplete ${format.signature} level data.` );
			return false; // abort
		}
		// Return result.
		return result; // successfully parsed
	}

	//-------------------------
	// NW File Encoding
	//-------------------------
	// Encodes the provided board + metadata to `.nw` file format.
	// RETURNS: [string] Fully formatted `.nw` file content.
	// * data	- [object] { board, links, signs, npcs, ...pluginData }
	encode( { version, ...data } ) {
		//--------------------------------
		// Validate Version
		//--------------------------------
		// Use an explicit signature, or the default registered for this data.
		const format =
			version==null
				? this.constructor.getDefaultVersion( data )
				: this.constructor.getVersion( version );

		// Fail if the requested version has no registered definition.
		if ( !format )
			throw new Error( `Unsupported level version: ${version}` );

		// Validate the required BOARD or LAYER structure before writing.
		if ( !format.validate(data,this.client.config.levelGrid) )
			throw new Error( `Incomplete ${format.signature} level data.` );

		//--------------------------
		// Encode Plugin Keyword Blocks
		//--------------------------
		// Start the file with the registered signature.
		let out = `${format.signature}\n`;
		// Iterate each registered keyword & compile applicable code.
		for ( const keyword of this.constructor.keywords ) {
			// Grab encoder function, keyword, & value.
			const encoderFn	= this.constructor.keywordEncoders[keyword];
			const key		= keyword==='LAYER' ? 'layers' : keyword.toLowerCase();;
			const value		= data[key];
			// Require encoder function to be a function.
			if ( typeof encoderFn!=='function' || value==null ) continue;
			// Give each encoder the resolved definition, not a signature guess.
			const lines     = encoderFn( this, value, format );
			// Iterate each line and compile the output.
			for ( const line of lines ) out += line + '\n';
		}

		//--------------------------------
		// Finish & Return
		//--------------------------------
		// Return encoded data.
		return out; // output
	}
}

// Make JestParserLevel globally accessible for plugins
window.JestParserLevel = JestParserLevel;
