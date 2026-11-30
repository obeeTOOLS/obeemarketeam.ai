import { useEffect } from 'react';

/**
 * Ensures installed PWA and mobile/tablet browsers never stay locked to a single orientation,
 * allowing seamless automatic rotation between Portrait and Landscape modes.
 */
export function useAutoRotateSupport(): void {
  useEffect(() => {
    const unlockOrientation = () => {
      try {
        const orientation = window.screen?.orientation;
        if (orientation && typeof orientation.unlock === 'function') {
          orientation.unlock();
        }
      } catch {
        // Browsers that do not allow unlock outside fullscreen safely ignore this
      }
    };

    const syncOrientationAttr = () => {
      const isLandscape = window.matchMedia('(orientation: landscape)').matches;
      document.documentElement.dataset.orientation = isLandscape ? 'landscape' : 'portrait';
    };

    unlockOrientation();
    syncOrientationAttr();

    const orientationApi = window.screen?.orientation;
    orientationApi?.addEventListener?.('change', syncOrientationAttr);
    window.addEventListener('orientationchange', syncOrientationAttr);
    window.addEventListener('resize', syncOrientationAttr);

    return () => {
      orientationApi?.removeEventListener?.('change', syncOrientationAttr);
      window.removeEventListener('orientationchange', syncOrientationAttr);
      window.removeEventListener('resize', syncOrientationAttr);
    };
  }, []);
}
