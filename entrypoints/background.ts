export default defineBackground(() => {
  console.log('Blinq Inspector background loaded', { id: browser.runtime.id });

  // The floating panel is injected directly into the content script
  // No background logic needed
});
