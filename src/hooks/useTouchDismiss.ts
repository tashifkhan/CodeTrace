import { useEffect, type RefObject } from 'react'

/** Clear a touch selection on a tap outside `ref` or on any scroll. Touch has no
 *  "pointer left" moment to clear on: lifting the finger is how a tap ends. */
export function useTouchDismiss(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  select: (selection: null) => void,
) {
  useEffect(() => {
    if (!active) return
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) select(null)
    }
    const onScroll = () => select(null)
    // Capture, because scroll events from inner scrollers don't bubble.
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [ref, active, select])
}
