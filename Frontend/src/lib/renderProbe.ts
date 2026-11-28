// Counts how many times <App /> has re-rendered.
// Used at the mid-review to prove renders do not grow with message rate.
export const renderCounts = { app: 0 };

// Written by the canvas loop, read once per second by the stats overlay.
// Plain numbers (not React state) so measuring never causes a re-render.
export const canvasStats = {
  fps: 0, // requestAnimationFrame callbacks per second (60 = healthy)
  drawMs: 0, // smoothed time spent painting one frame
  visible: 0, // vehicles inside the viewport at the last paint
};
