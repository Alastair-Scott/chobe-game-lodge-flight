import type { PerspectiveCamera } from 'three'
import type { wildlife } from './wildlife'
import { clamp, pick, random } from './mesh'

type Herd = ReturnType<typeof wildlife>['herd']
export function sound() {
  const ctx = new AudioContext()
  const music = ctx.createGain(),
    animals = ctx.createGain()
  const master = ctx.createGain()
  master.gain.value = 0.65
  master.connect(ctx.destination)
  music.connect(master)
  animals.connect(master)
  const echo = ctx.createDelay(),
    feedback = ctx.createGain()
  echo.delayTime.value = 0.514
  feedback.gain.value = 0.18
  music.connect(echo).connect(feedback)
  feedback.connect(echo)
  feedback.connect(master)

  function note(
    bus: AudioNode,
    time: number,
    freq: number,
    volume: number,
    decay: number,
    type: OscillatorType = 'sine',
    attack = 0.01,
    end = freq,
  ) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, time)
    osc.frequency.exponentialRampToValueAtTime(end, time + decay)
    gain.gain.setValueAtTime(0.00001, time)
    gain.gain.linearRampToValueAtTime(volume, time + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, time + decay)
    osc.connect(gain).connect(bus)
    osc.start(time)
    osc.stop(time + decay + 0.03)
    return osc
  }

  // Interlocking wooden bass and thumb-piano parts, in 12/8.
  const roots = [38, 43, 47, 45, 38, 43, 40, 45]
  const tune = [
    [74, 0, 69, 0, 66, 0, 69, 0, 0, 0, 62, 0],
    [67, 0, 0, 71, 0, 69, 0, 0, 0, 0, 0, 0],
    [66, 0, 69, 71, 0, 0, 74, 0, 0, 78, 0, 0],
    [76, 0, 0, 0, 0, 74, 69, 0, 0, 0, 0, 0],
  ]
  const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12)
  let cursor = ctx.currentTime,
    step = 0,
    call = 1
  function playBeat(time: number) {
    const bar = Math.floor(step / 12),
      i = step % 12
    const root = roots[bar % 8],
      f = pitch(root)
    if (i === 0) {
      note(music, time, f, 0.112, 5.6, 'sine', 0.23)
      note(music, time, 1.5 * f, 0.04, 4.5, 'sine', 0.49)
    }
    if (i % 3 === 0 || i === 8) {
      const key = root + (i === 0 ? 12 : i === 6 ? 19 : 24)
      note(music, time, pitch(key), i === 0 ? 0.15 : 0.083, 1.32)
      note(music, time, pitch(key) * 3.99, 0.023, 0.21)
    }
    const key = tune[bar % 4][i]
    if (key && bar % 8 !== 7) {
      const freq = pitch(key + (bar % 8 >= 4 ? -12 : 0))
      note(music, time, freq, 0.106, 2.2)
      note(music, time, freq * 2.01, 0.023, 0.52)
      note(music, time, freq * 5.08, 0.014, 0.14)
    }
    if (i === 0 || i === 7) note(music, time, 105, 0.084, 0.37, 'sine', 0.006, 49)
    step++
  }

  function calls(camera: PerspectiveCamera, herd: Herd, night: number) {
    const now = ctx.currentTime
    const close = herd.filter(
      (a) =>
        (a.kind === 'elephant' || a.kind === 'hippo') &&
        a.position.distanceToSquared(camera.position) < 48 ** 2,
    )
    const source = close.length && random() < 0.47 ? pick(close) : undefined
    const pan = ctx.createStereoPanner()
    pan.connect(animals)
    if (source) {
      const local = camera.worldToLocal(source.position.clone())
      pan.pan.value = clamp(local.x / 18, -1, 1)
      const vol = 0.18 / (1 + local.length() * 0.058)
      if (source.kind === 'elephant') {
        for (let i = 1; i <= 4; i++) {
          const osc = note(pan, now, 185 * i, vol / i, 1.7, 'triangle', 0.31, 156 * i)
          osc.frequency.exponentialRampToValueAtTime(358 * i, now + 0.34)
          osc.frequency.exponentialRampToValueAtTime(302 * i, now + 0.72)
        }
      } else {
        for (let i = 0; i < 4; i++)
          note(pan, now + i * 0.33, 151 - i * 12, vol * 1.4, 0.44, 'triangle', 0.06, 68)
      }
    } else {
      pan.pan.value = random(-0.93, 0.93)
      const freq = night > 0.6 ? random(410, 620) : random(1280, 2310)
      const count = night > 0.6 ? 2 : pick([2, 3, 5])
      for (let j = 0; j < count; j++) {
        const start = now + j * (night > 0.6 ? 0.63 : 0.21)
        const f = freq * random(0.93, 1.08)
        const osc = note(
          pan,
          start,
          f,
          random(0.021, 0.043),
          night > 0.6 ? 0.61 : 0.26,
          'sine',
          0.04,
          f * 0.8,
        )
        osc.frequency.exponentialRampToValueAtTime(f * (night > 0.6 ? 1.08 : 1.28), start + 0.084)
      }
    }
    call = now + random(2.8, 7.4)
  }
  function volume(m: number, a: number) {
    music.gain.setTargetAtTime(m, ctx.currentTime, 0.04)
    animals.gain.setTargetAtTime(a, ctx.currentTime, 0.04)
  }
  function update(camera: PerspectiveCamera, herd: Herd, night: number) {
    const now = ctx.currentTime
    if (cursor < now - 0.15) cursor = now
    while (cursor < now + 0.18) {
      playBeat(cursor)
      cursor += 0.257
    }
    if (now > call) calls(camera, herd, night)
  }
  return { volume, update, resume: () => ctx.resume(), pause: () => ctx.suspend() }
}
