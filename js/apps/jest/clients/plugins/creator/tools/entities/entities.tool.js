//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestAlert: js/apps/jest/clients/plugins/creator/tools/entities/entities.tool.js loaded' );

//-------------------------
// JestToolEntities Class
//-------------------------
// This class frames an [object] that serves as a base usable tool.
class JestToolEntities extends JestToolCurator {
	// UI handling properties
	toolbar     = null;         // [object] JestToolbar for buttons
	imageSelect = null;         // JestInputFileSelect [object] for sprite image(s).
	// Dragging measurements
	dragStartX  = null;         // [number] original entity X
	dragStartY  = null;         // [number] original entity Y
	grabOffsetX = 0;            // [number] cursor offset in pixels
	grabOffsetY = 0;            // [number] cursor offset in pixels
	// Dragging state
	moved       = false;        // [bool] whether entity has moved

	//---------------------------------
	// Constructor
	//---------------------------------
	// Construct the [object].
	// RETURNS: [void].
	// * client		- [object] Application client that this piece belongs to.
	// * name		- [string] Value of tool name.
	constructor( client, name ) {
		super( client, name ); // call parent constructor
	}

	//-------------------------
	// Initialization
	//-------------------------
	// Build the element [object].
	// RETURNS: [void].
	// * name		- unique [string] value of component name in the system.
	// * classes	- [array] of classes to add to panel element.
	build( name='tool-entities', classes=[] ) {
		// Construct the parent panel.
		if ( classes===null ) classes = [];
		const defaultClasses = [ 'tool-entities' ];
		super.build( name, defaultClasses.mergeUnique(classes) );

		// Tool is empty by default.
		this.jot( 'mode', 'empty' ); // tool is idle to start

		//---------------------------------
		// Create Image File Select Input [object]
		//---------------------------------
		// Add file open file-select input [object] to filemenu.
		const filetypes   = this.client.imager.filetypes.join( ', .' );
		const imageSelect = new JestInputFileSelect( this.client, `.${filetypes}` );
		this.imageSelect  = imageSelect;
		imageSelect.build( 'imageSelect', ['open-image-select'] );
		// Add image file-select input field to buttons toolbar.
		//this.panel.refs.buttons.addPanel( 'imageSelect', imageSelect.panel );
	}

	//---------------------------------
	// Enable & Disable
	//---------------------------------
	// Enable the entities tool.
	// RETURNS: [boolean].
	enable() {
		// Check parent constructor.
		if ( !super.enable() ) return false;
		// Add event listener(s)
		this.jot( 'enabled', true ); // enable entities
		this.reset(); // reset the tool
		return true;  // success
	}

	// Disable the entities tool.
	// RETURNS: [boolean].
	disable() {
		// Check parent constructor.
		if ( !super.disable() ) return false;
		// Cancel active interaction.
		this.reset();
		// Remove mouse listeners.
		this.removeTargetListeners();
		this.removeGlobalListeners();
		this.jot( 'enabled', false );
		this.updateItemCursor(); // update cursor
		return true;
	}

	//-------------------------
	// Resetting Methods
	//-------------------------
	// Reset tool interaction and selection.
	// RETURNS: [void].
	reset() {
		//--------------------------------
		// Remove Event Listeners
		//--------------------------------
		this.removeTargetListeners();
		this.removeGlobalListeners();

		//--------------------------------
		// Clear Selection
		//--------------------------------
		this.dragStartX  = null;
		this.dragStartY  = null;
		this.grabOffsetX = 0;
		this.grabOffsetY = 0;
		this.moved       = false;
		this.hovered     = null;
		this.selected    = null;
		// Return to idle mode.
		this.jot( 'mode', 'empty' );

		//--------------------------------
		// Register Mouse Listeners
		//--------------------------------
		// Install curator-item interaction only when a canvas exists and
		// the Entities tool currently owns input.
		if ( this.target && this.skim('enabled') ) {
			// Select the entity and begin a possible drag.
			this.target.register(
				'mousedown', 'entitySelectStart',
				e=>this.checkClick(e), 'dom'
				);

			// Open the selected entity's larger editor.
			this.target.register(
				'dblclick', 'entityDoubleClick',
				e=>this.checkItemDoubleClick(e), 'dom'
				);

			// Track the entity currently beneath the pointer.
			this.target.register(
				'mousemove', 'entityHover',
				e=>this.updateItemCursor(e), 'dom'
				);
		}

		//--------------------------------
		// Emit Reset Event
		//--------------------------------
		this.emit( 'reset', null, this );
	}

	//-----------------------------
	// Dragging Entity Method(s)
	//-----------------------------
	// Begin dragging the selected entity.
	// RETURNS: [void].
	// * e - [MouseEvent] starting mouse event
	startDragEntity( e ) {
		//--------------------------------
		// Validate Selection / Gatekeep
		//--------------------------------
		// Object must be set.
		const object = this.selected;
		if ( !object ) return;
		// Readonly NPCs may be selected, but not moved.
		if ( object.data.readonly===true ) return;

		//--------------------------------
		// Calculate Measurements
		//--------------------------------
		const mouse = this.target.mousePos( e );
		const units = this.anchor.units;
		// Store original coordinates.
		this.dragStartX  = Number( object.data.x );
		this.dragStartY  = Number( object.data.y );
		// Calculate entity's pixel position.
		const x     = this.dragStartX * units;
		const y     = this.dragStartY * units;
		// Preserve where the cursor grabbed the image.
		this.grabOffsetX = mouse.x - x;
		this.grabOffsetY = mouse.y - y;
		this.moved  = false;

		//--------------------------------
		// Change Mode
		//--------------------------------
		this.jot( 'mode', 'dragging' );
		this.updateItemCursor(); // update cursor

		//--------------------------------
		// Add Event Listeners
		//--------------------------------
		// Add a listener for when the mouse moves.
		this.target.register(
			'mousemove', 'entityDragging',
			e=>this.dragEntity(e), 'window'
			);
		// Add a listener for all mouse-up event(s).
		this.target.register(
			jsos.mouseUps, 'entityDragged',
			e=>this.endDragEntity(e), 'window'
			);

		//--------------------------------
		// Emit Drag Start
		//--------------------------------
		this.emit(
			'dragStart', null,
			{ object, x: this.dragStartX, y: this.dragStartY }
			);
	}

	// Move the selected entity with the cursor.
	// RETURNS: [void].
	// * e - [MouseEvent] movement event
	dragEntity( e ) {
		//--------------------------------
		// Validate Dragging State
		//--------------------------------
		if ( !this.skim('enabled') ) return;
		if ( this.skim('mode')!=='dragging' ) return;
		const object = this.selected;
		if ( !object ) return;

		//--------------------------------
		// Calculate New Coordinates
		//--------------------------------
		const mouse	 = this.target.mousePos( e );
		const units  = this.anchor.units;
		// Convert pixel position to level coordinates.
		let x = (mouse.x-this.grabOffsetX) / units;
		let y = (mouse.y-this.grabOffsetY) / units;

		//--------------------------------
		// Apply Axis Lock
		//--------------------------------
		// Get keyboard modifiers.
		const mod  = this.getModifiers( e );
		// Shift locks movement to the dominant axis.
		if ( mod.shift ) {
			const dx = Math.abs( x-this.dragStartX );
			const dy = Math.abs( y-this.dragStartY );
			if ( dx>dy )
				y  = this.dragStartY;
			else x = this.dragStartX;
		}

		//--------------------------------
		// Validate Coordinates
		//--------------------------------
		if ( !Number.isFinite(x) || !Number.isFinite(y) )
			return; // abort
		// Match coordinate precision used by numeric fields.
		x = Math.round(x*4) / 4;
		y = Math.round(y*4) / 4;
		// Skip unchanged positions.
		if ( x===Number(object.data.x) && y===Number(object.data.y) )
			return; // unmoved

		//--------------------------------
		// Update Entity Position
		//--------------------------------
		object.updateData( 'x', x );
		object.updateData( 'y', y );
		this.moved = true;

		//--------------------------------
		// Emit Movement Event
		//--------------------------------
		this.emit( 'dragging', null, { object, x, y } );
	}

	// Finish dragging the selected entity.
	// RETURNS: [void].
	// * e - [MouseEvent] release event
	endDragEntity( e ) {
		//--------------------------------
		// Validate Dragging State
		//--------------------------------
		if ( this.skim('mode')!=='dragging' ) return;
		const object = this.selected;
		//--------------------------------
		// Remove Event Listeners
		//--------------------------------
		// Cleanup listener(s).
		this.target.unregister( 'mousemove', 'entityDragging' );
		this.removeGlobalListeners();
		//--------------------------------
		// Restore Selection Mode
		//--------------------------------
		this.jot( 'mode', (object?'selected':'empty') );
		//--------------------------------
		// Emit Completed Movement
		//--------------------------------
		if ( object && this.moved ) {
			this.emit( 'dragged', null,
				{
				object,
				before : { x: this.dragStartX, y: this.dragStartY },
				after  : { x: Number(object.data.x), y: Number(object.data.y) }
				});
		}
		// Clear drag state.
		this.moved      = false;
		this.dragStartX = null;
		this.dragStartY = null;
		this.updateItemCursor( e ); // update cursor
	}

	//------------------------------
	// Modifier Helper: Get Modifiers
	//------------------------------
	// Returns modifier flags based on current mouse event.
	getModifiers( e ) {
		return {
			alt	      : !!e.altKey,
			shift     : !!e.shiftKey,
			square    : !!( e.altKey && e.shiftKey ),
			axisLock  : !!( e.shiftKey && !e.altKey ),
			duplicate : !!( e.altKey && !e.shiftKey )
			};
	}

	//-------------------------
	// Selection Method(s)
	//-------------------------
	// Check whether the user pressed an entity and begin dragging it.
	// RETURNS: [JestCuratorObject|null] clicked entity or null.
	// * e - [MouseEvent] mouse-down event.
	checkClick( e ) {
		//--------------------------------
		// Validate Entity Interaction
		//--------------------------------
		// Do not begin a second selection while a drag is active.
		if ( this.skim('mode')==='dragging' )
			return null; // abort

		//--------------------------------
		// Run Shared Curator Hit Testing
		//--------------------------------
		// Calling super is essential. Calling this.checkClick() here caused
		// the original infinite recursion at line 330.
		const object = super.checkItemClick( e, true );
		if ( !object ) return null;

		//--------------------------------
		// Begin Entity Drag
		//--------------------------------
		// The shared method has already committed item selection and emitted
		// itemSelected. The selected entity can now become draggable.
		this.startDragEntity( e );
		return object;
	}

	//---------------------------------
	// Set Target
	//---------------------------------
	// Assign the workspace canvas.
	// RETURNS: [boolean].
	// * target - [ElementCanvas] canvas to interact with
	setTarget( target ) {
		//--------------------------------
		// Validate Mode
		//--------------------------------
		// Cannot change canvas during interaction.
		if ( this.skim('enabled') || this.skim('mode')==='dragging' ) {
			console.warn( 'Entities cannot change target while enabled.' );
			return false; // abort
		}
		//--------------------------------
		// Call Parent setTarget()
		//--------------------------------
		// Immediately return the parent's call to setTarget().
		return super.setTarget( target );
	}

	// Calculate one entity's hit-test rectangle.
	// RETURNS: [object|null] { x, y, w, h } in canvas pixels.
	// * object - [JestCuratorObject] entity being measured.
	getItemBounds( object ) {
		const data = object?.data;
		if ( !data ) return null;

		//--------------------------------
		// Resolve Entity Image
		//--------------------------------
		const image = data.image;
		const valid = Boolean(
			image?.canvas &&
			image.skim('image')==='drawn'
			);

		//--------------------------------
		// Calculate Canvas Position
		//--------------------------------
		const units = this.anchor.units;
		const x     = Number( data.x ) * units;
		const y     = Number( data.y ) * units;

		//--------------------------------
		// Calculate Entity Dimensions
		//--------------------------------
		// Notes use the dedicated 32x32 marker. Hooks without a loaded
		// custom image use the existing fallback NPC dimensions.
		const fallbackWidth  = data.type==='note' ? 32 : 45;
		const fallbackHeight = data.type==='note' ? 32 : 48;
		const w = valid ? image.canvas.width  : fallbackWidth;
		const h = valid ? image.canvas.height : fallbackHeight;

		// The shared JestToolCurator method performs the final validation
		// and point-versus-rectangle comparison.
		return { x, y, w, h };
	}

	// Determine whether an entity curator object may receive input.
	// RETURNS: [boolean] true when interaction is allowed.
	// * e - [MouseEvent|null] current mouse event.
	canInteractWithItems( e=null ) {
		// Require the shared curator conditions first.
		if ( !super.canInteractWithItems(e) )
			return false; // abort

		// An active drag owns the mouse until endDragEntity() finishes.
		return this.skim('mode')!=='dragging';
	}

	// Update entity hover and cursor state.
	// RETURNS: [JestCuratorObject|null] hovered or dragged object.
	// * e - [MouseEvent|null] current mouse event.
	updateItemCursor( e=null ) {
		//--------------------------------
		// Preserve Drag Cursor
		//--------------------------------
		if ( this.skim('mode')==='dragging' ) {
			this.hovered = this.selected;

			// Use the actual target canvas; the former implementation used
			// an undefined local variable named canvas.
			if ( this.target?.el )
				this.target.el.style.cursor = 'grabbing';

			return this.selected;
		}

		//--------------------------------
		// Use Shared Hover Detection
		//--------------------------------
		return super.updateItemCursor( e, true );
	}

	// Select an entity object.
	// RETURNS: [JestCuratorObject|false] selected object or false.
	// * e      - [MouseEvent|null] source event.
	// * object - [JestCuratorObject] entity to select.
	selectItem( e=null, object=null ) {
		if ( !object ) return false; // abort

		//--------------------------------
		// Set Mode Before Emitting
		//--------------------------------
		// itemSelected listeners must see the completed "selected" mode.
		this.jot( 'mode', 'selected' );

		// The parent commits the object and emits itemSelected.
		return super.selectItem( e, object );
	}

	// Clear the current entity selection.
	// RETURNS: [JestCuratorObject|null] previous object or null.
	deselectItem() {
		// Do not interrupt an active entity drag.
		if ( this.skim('mode')==='dragging' )
			return null; // abort

		//--------------------------------
		// Set Mode Before Emitting
		//--------------------------------
		// itemDeselected listeners must see the completed "empty" mode.
		this.jot( 'mode', 'empty' );

		// The parent deselects any item and emits event.
		return super.deselectItem();
	}

	//--------------------------------
	// Compatibility Methods
	//--------------------------------
	// Preserve existing callers such as tool.select(null,object) without
	// forcing the Entities plugin to change every programmatic selection.
	select( e=null, object=null ) {
		return this.selectItem( e, object );
	}

	// Preserve existing delete and reset callers using tool.deselect().
	deselect() {
		return this.deselectItem();
	}

	//-------------------------
	// Remove Listeners
	//-------------------------
	// Remove entity target listener(s).
	removeTargetListeners() {
		if ( !this.target ) return;
		this.target.unregister( 'mousedown', 'entitySelectStart' );
		this.target.unregister( 'dblclick', 'entityDoubleClick' );
		this.target.unregister( 'mousemove', 'entityDragging' );
		this.target.unregister( 'mousemove', 'entityHover' );
	}
	// Remove window listener(s).
	removeGlobalListeners() {
		if ( !this.target ) return;
		this.target.unregister( jsos.mouseUps, 'entityDragged' );
	}
}
