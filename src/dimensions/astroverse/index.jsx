import './index.css'
import { AstroversePage } from './AstroversePage'
import { Experience } from './scene/Experience'


export function AstroverseScene() {
  return <Experience isInteractiveRoute />
}

export function AstroverseOverlay({ onExit }) {
  return <AstroversePage onExit={onExit} />
}
