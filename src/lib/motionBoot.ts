/**
 * Motion boot script, kept in its own file with no React imports so the root layout
 * (a server component) can use it.
 */

declare global {
  interface Window {
    __wosMotionReady?: boolean;
    __wosMotionExpired?: boolean;
  }
}

/**
 * Inline script for <head>. It adds `js-motion` to <html> before first paint, which is
 * what lets reveal-on-scroll content start hidden. If the app has not started within
 * 3 seconds (script failed, very slow phone), it takes the class off again so nothing
 * stays invisible.
 */
export const MOTION_BOOT_SCRIPT =
  "(function(){var d=document.documentElement;d.classList.add('js-motion');setTimeout(function(){if(!window.__wosMotionReady){window.__wosMotionExpired=true;d.classList.remove('js-motion')}},3000)})()";
