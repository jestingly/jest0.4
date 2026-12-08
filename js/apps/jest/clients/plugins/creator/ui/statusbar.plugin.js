//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/clients/plugins/creator/ui/statusbar.plugin.js loaded' );

// Status bar plugin.
(function( window ) {
	// Define the plugin [object]
	var type    = 'ui';
	var subtype = 'statusbar';
	var plugin  = {
		//--------------------------------
		// Plugin Setup Function
		//--------------------------------
		init: function( client ) {
			//---------------------------------
			// Create Status Bar [object]
			//---------------------------------
			// Create the statusbar.
			const statusbar  = new JestStatusbar( client );
			client.statusbar = statusbar; // set toolbar
			statusbar.build(); // build statusbar

			// Add statusbar to client interface.
			client.panel.refs.status.addPanel( 'statusbar', statusbar.panel );

			// Set initial message.
			statusbar.cite( 'building ...' );

			// Update the status bar when the application is finished building.
			client.register(
				'postbuild', 'statusbarUpdate',
				() => {
					let message = 'Welcome to <b>Tiler</b>';
					message += ' by <strong>JEST®</strong>';
					message += ' • Copyright© 2026';
					message += ' • All Rights Reserved.';
					statusbar.cite( message );
				});

			//-------------------------
			// Set Copyright Notice
			//-------------------------
			// Add menu title.
			statusbar.panel.createPanel({
				name    : 'copyright',
				tag     : 'div',
				classes : [ 'jest-copyright' ],
				text    : 'Copyright <b>©</b> 2026 <strong>JEST® v0.47</strong>. All rights reserved.'
				});

			//---------------------------------
			// Create Loading Bar [object]
			//---------------------------------
			// Add a loading bar to the status bar.
			const loadbar  = new JestLoadbar( client );
			client.loadbar = loadbar; // keep ref
			loadbar.build( 'jest-loadbar', ['jest-ani-stripes'] );  // build loadbar
			statusbar.panel.addPanel( 'loadbar', loadbar.panel );   // add to statusbar DOM

			//---------------------------------
			// Create Live Coordinate Reporter
			//---------------------------------
			// Provide tools with one centralized method for displaying live
			// cursor, selection, movement, and transformation coordinates.
			// This prevents each tool from directly constructing statusbar HTML.
			client.reportLevelCoordinates = data => {
				//--------------------------------
				// Validate Coordinate Report
				//--------------------------------
				// Require a usable status bar and coordinate report.
				if ( !statusbar?.cite || !data ) return;

				// Clear the coordinate display when explicitly requested.
				if ( data.mode==='clear' ) {
					statusbar.cite( '' );
					return; // abort
				}

				//--------------------------------
				// Build Cursor Coordinate Report
				//--------------------------------
				// Ordinary pointer tracking displays the hovered level cell and
				// its corresponding source tile when one exists.
				if ( data.mode==='cursor' ) {
					let message = `<strong>level</strong> (${data.x},${data.y})`;

					// Append tileset coordinates when the cell contains a tile.
					if ( data.tile?.ts!==undefined )
						message +=
							` → <strong>tile</strong> ` +
							`(${data.tile.tx},${data.tile.ty})`;

					statusbar.cite( message );
					return; // finish
				}

				//--------------------------------
				// Build Selection Trace Report
				//--------------------------------
				// Live marquee selection tracing includes its operation,
				// origin, inclusive ending coordinate, and dimensions.
				if ( data.mode==='selecting' ) {
					// Choose a readable label for the modifier operation.
					const operation =
						data.action==='add' ? 'add' :
						data.action==='sub' ? 'subtract' : 'select';

					// Assign a visual marker to additive and subtractive traces.
					const marker =
						data.action==='add' ? '+' :
						data.action==='sub' ? '−' : '';

					// Report the tracer's live tile rectangle.
					let message =
						`<strong>${marker}${operation}</strong> ` +
						`(${data.x},${data.y}) → ` +
						`(${data.endX},${data.endY}) ` +
						`• <strong>${data.w}×${data.h}</strong>`;

					// Explain simultaneous Shift+Option behavior accurately.
					// Shift currently wins the add/subtract decision in the tool.
					if ( data.shift && data.alt )
						message += ' • <strong>Shift+Option</strong>';

					statusbar.cite( message );
					return; // finish
				}

				//--------------------------------
				// Build Selection Movement Report
				//--------------------------------
				// Report the new bounds while moving a floating selection.
				if ( data.mode==='dragging' ) {
					let message =
						`<strong>move</strong> ` +
						`(${data.x},${data.y}) → ` +
						`(${data.endX},${data.endY}) ` +
						`• <strong>${data.w}×${data.h}</strong>`;

					// Shift locks movement to the dominant axis.
					if ( data.shift )
						message += ' • <strong>axis locked</strong>';

					// Option duplicates a selection when beginning a drag.
					if ( data.alt )
						message += ' • <strong>duplicate</strong>';

					statusbar.cite( message );
				}
			};

			//---------------------------------
			// Create Level Pointer Tracking
			//---------------------------------
			// Retrieve the shared level workspace canvas.
			const canvas = client.gameboard.display.getCanvas( 'workspace' );

			// Track ordinary pointer movement over the active level.
			canvas.register(
				['mousemove','mousedown','mouseup'],
				'trackTileXY',
				e => {
					//--------------------------------
					// Validate Application State
					//--------------------------------
					// Block status changes while the application is busy.
					if ( client.busy() ) return; // abort

					// Require an active level view.
					const state = client.getState();
					if ( !state?.levelView ) return; // abort

					// Retrieve the active level and layer.
					const view  = state.levelView;
					const level = view.file.context;
					const layer = level.getActiveLayer();
					if ( !layer ) return; // abort

					//--------------------------------
					// Resolve Level-Local Coordinates
					//--------------------------------
					// Read the pointer in full workspace coordinates.
					const position = canvas.mousePos( e );

					// Clear the report while over rulers, padding, or neighbors.
					if ( !canvas.containsRinkPoint(position) ) {
						client.reportLevelCoordinates({ mode: 'clear' });
						return; // abort
					}

					// Retrieve the active level's workspace rectangle.
					const rink   = canvas.getRinkBounds();

					// Convert workspace coordinates into active-level coordinates.
					// Subtracting rink.x/y is essential now that rulers and linked
					// level padding can move the active level away from 0,0.
					const localX = position.x-rink.x;
					const localY = position.y-rink.y;

					// Resolve the current zoomed tile dimensions independently.
					const unitX  = rink.w/rink.cols;
					const unitY  = rink.h/rink.rows;

					// Convert the local pixel position into tile coordinates.
					const x = Math.floor( localX/unitX );
					const y = Math.floor( localY/unitY );

					// Reject the far canvas boundary and invalid coordinates.
					if ( x<0 || y<0 || x>=rink.cols || y>=rink.rows ) {
						client.reportLevelCoordinates( { mode: 'clear' } );
						return; // abort
					}

					// Retrieve the tile beneath the pointer when one exists.
					const tile = layer.getTile( x, y );

					// Display the ordinary hover-coordinate report.
					client.reportLevelCoordinates({
						mode : 'cursor',
						x, y, tile
						});
				}, 'dom' );

			// Clear pointer information after leaving the workspace.
			canvas.register(
				'mouseleave', 'resetStatus',
				() => client.reportLevelCoordinates( { mode: 'clear' } ),
				'dom' );
		},

		//------------------------------ --
		// New Method(s) In Tiler Application
		//--------------------------------
		extend: function( Klass, proto ) {
			// Status bar(s)
			statusbar = null;  // [JestStatusbar] for displaying program status(es).
			loadbar   = null;  // [JestLoadbar] used to display loading status(es).
		}
	};
	// register with JestCreator
	if ( window.JestCreator && typeof window.JestCreator.use==='function' )
		window.JestCreator.use( type, plugin );
	else console.error( 'ui/statusbar.plugin.js load error: JestCreator.use() not found' );
})( window );
