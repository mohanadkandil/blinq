import ReactDOM from 'react-dom/client';
import FloatingInspector from './FloatingInspector';
import './style.css';

export default defineContentScript({
  matches: ['<all_urls>'],
  cssInjectionMode: 'ui',

  async main(ctx) {
    console.log('Blinq Inspector loaded');

    // Create a UI container for the floating panel
    const ui = await createShadowRootUi(ctx, {
      name: 'blinq-inspector',
      position: 'inline',
      onMount: (container) => {
        // Create root and render React component
        const root = ReactDOM.createRoot(container);
        root.render(<FloatingInspector />);
        return root;
      },
      onRemove: (root) => {
        root?.unmount();
      },
    });

    // Mount the UI
    ui.mount();
  },
});
