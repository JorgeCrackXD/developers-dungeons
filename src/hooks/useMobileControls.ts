import { useCallback, useEffect, useState } from 'react';

export type TouchControlMode = 'auto' | 'on' | 'off';

const TOUCH_MODE_STORAGE_KEY = 'polo_dungeons_touch_mode_v1';

function readStoredTouchMode(): TouchControlMode {
  try {
    const val = localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
    if (val === 'auto' || val === 'on' || val === 'off') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

function detectInitialTouch(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent);
  return coarse || uaMobile || (hasTouch && Math.min(window.innerWidth, window.innerHeight) <= 1024);
}

export interface MobileControlsState {
  touchMode: TouchControlMode;
  showTouchControls: boolean;
  isTouchDevice: boolean;
  isPortrait: boolean;
  isCompactViewport: boolean;
  showRotateHint: boolean;
  cycleTouchMode: () => void;
  toggleTouchControls: () => void;
  dismissRotateHint: () => void;
}

export function useMobileControls(): MobileControlsState {
  const [touchMode, setTouchMode] = useState<TouchControlMode>(() => readStoredTouchMode());
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => detectInitialTouch());
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Math.min(window.innerWidth, window.innerHeight) <= 768 || window.innerWidth <= 900
      : false
  );
  const [rotateHintDismissed, setRotateHintDismissed] = useState(false);

  useEffect(() => {
    const updateViewport = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
      setIsCompactViewport(
        Math.min(window.innerWidth, window.innerHeight) <= 768 || window.innerWidth <= 900
      );
      if (detectInitialTouch()) {
        setIsTouchDevice(true);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setIsTouchDevice(true);
      }
    };

    const coarseMedia = window.matchMedia?.('(pointer: coarse)');
    const handleMediaChange = () => {
      if (coarseMedia?.matches) {
        setIsTouchDevice(true);
      }
    };

    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    coarseMedia?.addEventListener?.('change', handleMediaChange);

    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
      window.removeEventListener('pointerdown', handlePointerDown);
      coarseMedia?.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  const persistMode = useCallback((next: TouchControlMode) => {
    setTouchMode(next);
    try {
      localStorage.setItem(TOUCH_MODE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const showTouchControls =
    touchMode === 'on' ? true : touchMode === 'off' ? false : isTouchDevice;

  const toggleTouchControls = useCallback(() => {
    persistMode(showTouchControls ? 'off' : 'on');
  }, [persistMode, showTouchControls]);

  const cycleTouchMode = useCallback(() => {
    const order: TouchControlMode[] = ['auto', 'on', 'off'];
    const next = order[(order.indexOf(touchMode) + 1) % order.length];
    persistMode(next);
  }, [persistMode, touchMode]);

  const dismissRotateHint = useCallback(() => {
    setRotateHintDismissed(true);
  }, []);

  const showRotateHint =
    (isTouchDevice || isCompactViewport) && isPortrait && !rotateHintDismissed;

  return {
    touchMode,
    showTouchControls,
    isTouchDevice,
    isPortrait,
    isCompactViewport,
    showRotateHint,
    cycleTouchMode,
    toggleTouchControls,
    dismissRotateHint,
  };
}
