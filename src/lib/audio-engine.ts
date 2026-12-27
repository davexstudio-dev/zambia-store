import type { AudioTrack } from "./audio-tracks"

/** One player for the whole tab: it survives component remounts. */
let context: AudioContext | null = null
let master: GainNode | null = null
let timer: ReturnType<typeof setInterval> | null = null
let playing: string | null = null

export function setAudioVolume(volume: number): void {
  if (master) master.gain.value = volume * 0.25
}

export function stopAudio(): void {
  if (timer) clearInterval(timer)
  timer = null
  playing = null
  void context?.suspend()
}

/** Must run from a user gesture: browsers refuse to start audio otherwise. */
export function playAudio(track: AudioTrack, volume: number): void {
  if (typeof window === "undefined" || !window.AudioContext) return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
  }
  void context.resume()
  setAudioVolume(volume)
  if (playing === track.id) return
  if (timer) clearInterval(timer)
  playing = track.id

  let index = 0
  const tick = () => {
    if (!context || !master) return
    const frequency = track.notes[index % track.notes.length]
    index += 1
    if (!frequency) return
    const now = context.currentTime
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    oscillator.type = track.wave
    oscillator.frequency.value = frequency
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.exponentialRampToValueAtTime(0.6, now + 0.05)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + track.step * 1.4)
    oscillator.connect(envelope)
    envelope.connect(master)
    oscillator.start(now)
    oscillator.stop(now + track.step * 1.5)
  }
  tick()
  timer = setInterval(tick, track.step * 1000)
}
