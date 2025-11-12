# Blinq Inspector - Features

## 🎨 Beautiful Floating Panel Design

### Visual Design
- **Elegant white panel** with rounded corners (16px border-radius)
- **Sophisticated shadows**: `0 10px 40px rgba(0, 0, 0, 0.15)` for depth
- **Minimalist UI** with clean spacing and typography
- **Gradient header** in blue tones (#4A90E2 to #357ABD)
- **Smooth animations** on all interactions

### Draggable & Movable
- Click and drag the header to move the panel anywhere on screen
- Position persists while panel is open
- Smooth dragging with visual feedback (cursor changes to 'grabbing')

### Collapsible
- Minimize button to collapse panel to just the header
- Expand button to restore full view
- Smooth height transition

### Floating Button
- When panel is closed, shows a circular blue button (bottom-right)
- Hover effect: scales up and enhances shadow
- Click to open the inspector panel

## ⌨️ Keyboard Shortcut
Press **Cmd/Ctrl + Shift + I** to toggle the panel visibility

## 🔍 Element Inspection

### Pick Mode
- Click "Pick Element" to activate inspector mode
- Cursor changes to crosshair
- Blue overlay highlights elements as you hover
- Click any element to inspect it

### React Detection
- Automatically detects React components via Fiber
- Shows beautiful gradient badge:
  - **Cyan/blue** for React components
  - **Orange/red** for HTML elements
- Displays component name prominently

### Information Display

#### For ALL Elements:
- Tag name (e.g., `<div>`)
- ID attribute
- Class names
- Computed CSS styles (top 8 most important)

#### For React Components:
- Component name (e.g., "Button", "UserProfile")
- Props object (formatted JSON)
- State (if available)
- Special React section with cyan accent

## 🎯 No Sidebar Required
- Injected directly into the page content
- Uses Shadow DOM for style isolation
- No browser sidebar needed
- Works on ALL websites

## 📱 Responsive Design
- Compact width (400px when open, 320px when minimized)
- Max height 600px with scrolling
- Custom scrollbar styling
- Mobile-friendly (though designed for desktop)

## 🛠️ Technical Features
- Built with React + TypeScript
- WXT framework for extension development
- Shadow DOM prevents CSS conflicts
- High z-index (2147483647) to stay on top
- Isolated styles won't affect page
