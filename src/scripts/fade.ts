const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)')

export function fade(update: () => void): Promise<void> {
  const canFade = 'CSSViewTransitionRule' in window && !isCalm.matches && !document.hidden
  if (canFade) return document.startViewTransition(update).updateCallbackDone
  update()
  return Promise.resolve()
}
