/**
 * Two short loops written as note lists and synthesised in the browser, so no audio file or
 * third-party recording is shipped. Author: ZAMBIA STORE project. Licence: CC0 1.0.
 */
export type AudioTrack = {
  id: "lagune" | "harmattan"
  title: string
  /** Duration of one step in seconds. */
  step: number
  wave: OscillatorType
  /** Frequencies in hertz, one per step; zero is a rest. */
  notes: readonly number[]
}

export const AUDIO_TRACKS: readonly AudioTrack[] = [
  {
    id: "lagune",
    title: "Lagune",
    step: 0.5,
    wave: "sine",
    notes: [262, 330, 392, 330, 294, 370, 440, 0, 349, 440, 523, 440, 392, 330, 294, 0],
  },
  {
    id: "harmattan",
    title: "Harmattan",
    step: 0.3,
    wave: "triangle",
    notes: [220, 0, 330, 294, 0, 220, 262, 0, 196, 0, 294, 262, 0, 196, 247, 0],
  },
]
