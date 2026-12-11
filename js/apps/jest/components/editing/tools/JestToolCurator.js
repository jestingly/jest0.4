//-------------------------------------------------------
// JEST ® All Rights Reserved
// Antago (God of Gravity), author of Graal2001 & Destiny
// Copyright ® 1999-2026
//-------------------------------------------------------
console.log( 'jestconsole.log: js/apps/jest/components/editing/tools/JestToolCurator.js loaded' );

//-------------------------
// JestToolCurator Class
//-------------------------
// This class supplies reusable canvas interaction for curator objects.
//
// Curator-item methods are deliberately named checkItemClick(),
// selectItem(), deselectItem(), and updateItemCursor(). This prevents
// tools such as JestToolMarquee from confusing curator-object selection
// with the tool's existing tile-selection methods and events.
class JestToolCurator extends JestTool {
	// Canvas target
	target	 = null;         // [ElementCanvas] workspace canvas
	// Entity selection
	selected = null;         // [JestCuratorObject|null] selected curator object
	hovered	 = null;         // [JestCuratorObject|null] hovered curator object

	//---------------------------------
	// Set Target
	//---------------------------------
	// Assign the canvas used for curator-object interaction.
	// RETURNS: [boolean] true when the target was accepted.
	// * target - [ElementCanvas] canvas to interact with.
	setTarget( target ) {
		//--------------------------------
		// Validate Target
		//--------------------------------
		// Curator hit testing requires an ElementCanvas because it uses
		// mousePos(), containsRinkPoint(), and the underlying DOM canvas.
		if ( !(target instanceof ElementCanvas) ) {
			console.warn( 'Entities target must be an ElementCanvas.' );
			return false; // abort
		}
		//--------------------------------
		// Store Target
		//--------------------------------
		this.target = target;
		return true; // success
	}

	//---------------------------------
	// Interaction Availability
	//---------------------------------
	// Determine whether curator objects may currently receive input.
	//
	// Individual tools may override this method to block curator-object
	// interaction during dragging, transforming, floating, or another
	// tool-specific mode.
	//
	// RETURNS: [boolean] true when curator items may be interacted with.
	// * e - [MouseEvent|null] current mouse event.
	canInteractWithItems( e=null ) {
		// Require both an active canvas and an enabled tool.
		if ( !this.target ) return false;
		if ( !this.skim('enabled') ) return false;

		return true; // interaction allowed
	}

	//---------------------------------
	// Curator Item Click
	//---------------------------------
	// Hit-test and select the curator object beneath a mouse click.
	//
	// This method does not change the tool's mode. A specialized tool may
	// change its mode inside selectItem() before the itemSelected event is
	// emitted.
	//
	// RETURNS: [JestCuratorObject|null] clicked object or null.
	// * e              - [MouseEvent] click event.
	// * deselectOnMiss - [boolean] whether empty space clears item selection.
	checkItemClick( e, deselectOnMiss=true ) {
		//--------------------------------
		// Validate Interaction
		//--------------------------------
		if ( !this.canInteractWithItems(e) ) return null;
		if ( e.button!==0 ) return null; // left mouse only

		//--------------------------------
		// Calculate Mouse Position
		//--------------------------------
		const mouse = this.target.mousePos( e );

		// Ignore preview and neighboring-canvas areas outside the editable rink.
		if ( !this.target.containsRinkPoint(mouse) )
			return null;

		//--------------------------------
		// Find Curator Object
		//--------------------------------
		const object = this.getItemAt( mouse.x, mouse.y );

		// Allow a specialized tool to preserve its sidebar selection when
		// an ordinary canvas location is clicked.
		if ( !object ) {
			if ( deselectOnMiss )
				this.deselectItem();

			return null; // no curator object beneath pointer
		}

		//--------------------------------
		// Select Curator Object
		//--------------------------------
		// selectItem() is dynamically dispatched so an inheriting tool can
		// set its mode before the itemSelected event is emitted.
		if ( !this.selectItem(e,object) )
			return null;

		return object;
	}

	//---------------------------------
	// Curator Item Double Click
	//---------------------------------
	// Hit-test the double-click and notify the active plugin.
	// RETURNS: [JestCuratorObject|null] double-clicked object or null.
	// * e - [MouseEvent] double-click event.
	checkItemDoubleClick( e ) {
		//--------------------------------
		// Validate Interaction
		//--------------------------------
		if ( !this.canInteractWithItems(e) ) return null;
		if ( e.button!==0 ) return null; // left mouse only

		//--------------------------------
		// Calculate Mouse Position
		//--------------------------------
		const mouse = this.target.mousePos( e );

		// Do not interact with previews outside the editable rink.
		if ( !this.target.containsRinkPoint(mouse) )
			return null;

		//--------------------------------
		// Find Curator Object
		//--------------------------------
		const object = this.getItemAt( mouse.x, mouse.y );
		if ( !object ) return null;

		//--------------------------------
		// Synchronize Selection
		//--------------------------------
		// Normally the preceding mousedown already selected this object.
		// This fallback also supports programmatically dispatched dblclicks.
		if ( this.selected!==object )
			this.selectItem( e, object );

		//--------------------------------
		// Emit Namespaced Event
		//--------------------------------
		// Do not use "doubleclick": specialized tools may already use it.
		this.emit( 'itemDoubleClick', null, object );

		return object;
	}

	//---------------------------------
	// Curator Item Hover
	//---------------------------------
	// Update the hovered curator object and, optionally, the canvas cursor.
	// RETURNS: [JestCuratorObject|null] hovered object or null.
	// * e           - [MouseEvent|null] current mouse event.
	// * applyCursor - [boolean] whether this method owns the CSS cursor.
	updateItemCursor( e=null, applyCursor=true ) {
		//--------------------------------
		// Validate Target
		//--------------------------------
		if ( !this.target?.el ) return null;

		const canvas = this.target.el;

		//--------------------------------
		// Handle Disabled or Busy State
		//--------------------------------
		if ( !this.canInteractWithItems(e) ) {
			this.clearItemHover();

			// A composite tool such as marquee may allow another cursor
			// routine to decide the cursor after this method returns.
			if ( applyCursor )
				canvas.style.cursor = '';

			return null;
		}

		//--------------------------------
		// Hit-Test Pointer
		//--------------------------------
		let object = null;

		if ( e ) {
			const mouse = this.target.mousePos( e );

			// Curator objects are interactive only inside the editable rink.
			if ( this.target.containsRinkPoint(mouse) )
				object = this.getItemAt( mouse.x, mouse.y );
		}

		//--------------------------------
		// Update Hover State
		//--------------------------------
		if ( this.hovered!==object ) {
			this.hovered = object;

			// Use a namespaced event so this cannot collide with another
			// kind of hover event owned by the specialized tool.
			this.emit( 'itemHover', null, object );
		}

		//--------------------------------
		// Update Cursor
		//--------------------------------
		if ( applyCursor )
			canvas.style.cursor = object ? 'pointer' : '';

		return object;
	}

	// Clear the current curator-object hover state.
	// RETURNS: [JestCuratorObject|null] previously hovered object.
	clearItemHover() {
		const previous = this.hovered;
		this.hovered   = null;

		// Notify listeners only when the hover state actually changed.
		if ( previous )
			this.emit( 'itemHover', null, null );

		return previous;
	}

	//---------------------------------
	// Curator Item Provider
	//---------------------------------
	// Request the curator objects supplied by the active tool plugin.
	// RETURNS: [array<JestCuratorObject>] available curator objects.
	getItems() {
		const items = [];

		// Use a generic event name. The old "getEntities" name prevented
		// non-entity tools from using the same interaction implementation.
		this.emit( 'getItems', null, items );

		return items;
	}

	//---------------------------------
	// Curator Item Bounds
	//---------------------------------
	// Return one curator object's canvas-pixel rectangle.
	//
	// Specialized tools override this method because an entity image and a
	// marquee region derive their dimensions from different data.
	//
	// RETURNS: [object|null] { x, y, w, h } in canvas pixels.
	// * object - [JestCuratorObject] object being measured.
	getItemBounds( object ) {
		return null; // specialized tool must supply dimensions
	}

	// Find the uppermost curator object beneath a canvas point.
	// RETURNS: [JestCuratorObject|null] hit object or null.
	// * x - [number] pointer X in canvas pixels.
	// * y - [number] pointer Y in canvas pixels.
	getItemAt( x, y ) {
		const items = this.getItems();

		// Reverse iteration matches the usual drawing order, allowing the
		// last-drawn object to receive the click first.
		for ( let i=items.length-1; i>=0; i-- ) {
			const object = items[i];

			// Ignore missing and explicitly hidden curator objects.
			if ( !object ) continue;
			if ( object.skim('visible')===false ) continue;

			// Allow the specialized tool to calculate its object rectangle.
			const bounds = this.getItemBounds( object );
			if ( !bounds ) continue;

			const bx = Number( bounds.x );
			const by = Number( bounds.y );
			const bw = Number( bounds.w );
			const bh = Number( bounds.h );

			// Reject incomplete or zero-sized rectangles.
			if ( ![bx,by,bw,bh].every(Number.isFinite) ) continue;
			if ( bw<=0 || bh<=0 ) continue;

			// Return the first uppermost rectangle containing the point.
			if ( x>=bx && x<bx+bw && y>=by && y<by+bh )
				return object;
		}

		return null;
	}

	//---------------------------------
	// Select Curator Item
	//---------------------------------
	// Store and emit a curator-object selection.
	// RETURNS: [JestCuratorObject|false] selected object or false.
	// * e      - [MouseEvent|null] source event.
	// * object - [JestCuratorObject] object to select.
	selectItem( e=null, object=null ) {
		if ( !object ) return false;

		//--------------------------------
		// Commit State Before Emitting
		//--------------------------------
		// Every state write occurs before itemSelected. Event listeners
		// therefore observe the completed selection, and no later write
		// unexpectedly overrides a listener's decision.
		this.selected = object;
		this.hovered  = object;

		// The event is deliberately not named "selected", because marquee
		// already emits "selected" for a completed tile-region selection.
		this.emit( 'itemSelected', null, object );

		return object;
	}

	//---------------------------------
	// Deselect Curator Item
	//---------------------------------
	// Clear curator-object selection and emit the previous object.
	// RETURNS: [JestCuratorObject|null] previous selection or null.
	deselectItem() {
		//--------------------------------
		// Commit State Before Emitting
		//--------------------------------
		// Capture the current selection.
		const previous = this.selected;
		// Clear the current selection.
		this.selected  = null;

		// Emit only when an actual object was deselected.
		if ( previous )
			this.emit( 'itemDeselected', null, previous );
		return previous;
	}
}
