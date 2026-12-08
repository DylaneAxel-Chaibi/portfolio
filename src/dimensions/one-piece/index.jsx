import { useEffect, useRef } from 'react'
import template from './index.html?raw'
import './style.css'

export default function OnePieceDimension({ onExit }) {
  const rootRef = useRef(null)
  const onExitRef = useRef(onExit)

  useEffect(() => {
    onExitRef.current = onExit
  }, [onExit])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const parsed = new DOMParser().parseFromString(template, 'text/html')
    root.innerHTML = parsed.body.innerHTML

    const exitButton = document.createElement('button')
    exitButton.id = 'btn-castle-exit'
    exitButton.className = 'btn btn-ghost'
    exitButton.textContent = 'Castle Portal'
    exitButton.addEventListener('click', () => onExitRef.current?.())

    const titleActions = root.querySelector('#title-overlay .btn-row')
    titleActions?.appendChild(exitButton)

    let handle
    let cancelled = false

    import('./game/main.js')
      .then(({ startGame }) => {
        if (cancelled) return null
        return startGame({ shipUrls: ['/one-piece/ship.glb'] })
      })
      .then((gameHandle) => {
        if (!gameHandle) return
        if (cancelled) {
          gameHandle.dispose()
          if (window.__portfolio === gameHandle) delete window.__portfolio
        } else {
          handle = gameHandle
        }
      })
      .catch((error) => {
        if (cancelled) return
        console.error(error)
        const statusText = root.querySelector('#status-text')
        if (statusText) statusText.textContent = `Unable to load the One Piece sea: ${error.message}. Try reloading the page.`
        root.querySelector('#status')?.setAttribute('data-state', 'error')
      })

    return () => {
      cancelled = true
      handle?.dispose()
      if (window.__portfolio === handle) delete window.__portfolio
      root.innerHTML = ''
      document.title = 'Infinite Castle'
    }
  }, [])

  return <div ref={rootRef} className="one-piece-dimension" />
}
