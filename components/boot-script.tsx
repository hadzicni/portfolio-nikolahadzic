/** Gives up on the boot if the bundle has not taken over by then. */
const GIVE_UP_AFTER = 3000;

/**
 * Decides before first paint whether the boot sequence runs, and covers the
 * page if so. Without it the page would flash up until React has loaded. The
 * cover itself is in `globals.css`.
 */
const script = `
try {
  if (!sessionStorage.getItem('booted') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var root = document.documentElement;
    root.dataset.boot = 'pending';
    setTimeout(function () {
      if (root.dataset.boot === 'pending') delete root.dataset.boot;
    }, ${GIVE_UP_AFTER});
  }
} catch (e) {}
`;

export function BootScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
