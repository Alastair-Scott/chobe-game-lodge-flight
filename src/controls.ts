import { clamp } from './mesh'

export function controls(
  canvas: HTMLCanvasElement,
  onStart: () => void,
  onPause: () => void,
  volume: (m: number, a: number) => void,
  home: () => void,
) {
  const menu = document.querySelector('dialog')!
  const start = document.querySelector<HTMLButtonElement>('#start')!
  const music = document.querySelector<HTMLInputElement>('#music')!
  const animals = document.querySelector<HTMLInputElement>('#animals')!
  const invert = document.querySelector<HTMLInputElement>('#inverted')!
  const stick = document.querySelector<HTMLElement>('#stick')!
  const knob = stick.querySelector('b')!
  const keys = new Set<string>()
  const touches = new Set<number>()
  let started = false,
    pointer: number | undefined,
    x = 0,
    y = 0,
    steer = 0,
    lift = 0
  if (matchMedia('(pointer:coarse)').matches)
    document.querySelector('#invitation')!.textContent = 'Tap to fly'
  try {
    music.value = localStorage.getItem('chobe.music') ?? music.value
    animals.value = localStorage.getItem('chobe.animals') ?? animals.value
    invert.checked = localStorage.getItem('chobe.invert') === 'true'
  } catch {
    /* Private browsing can disable storage. */
  }

  function begin() {
    if (menu.open) menu.close()
    start.hidden = true
    started = true
    onStart()
  }
  function pause() {
    if (menu.open) return
    keys.clear()
    touches.clear()
    pointer = undefined
    steer = lift = 0
    stick.hidden = true
    menu.showModal()
    onPause()
  }
  menu.oncancel = (event) => {
    event.preventDefault()
    begin()
  }
  start.onclick = begin
  document.querySelector('#resume')!.addEventListener('click', begin)
  document.querySelector('#pause')!.addEventListener('click', pause)
  document.querySelector('#home')!.addEventListener('click', () => {
    home()
    begin()
  })
  menu.oninput = () => {
    volume(music.valueAsNumber / 100, animals.valueAsNumber / 100)
    try {
      localStorage.setItem('chobe.music', music.value)
      localStorage.setItem('chobe.animals', animals.value)
      localStorage.setItem('chobe.invert', String(invert.checked))
    } catch {
      /* Keep preferences for this flight. */
    }
  }
  window.addEventListener('blur', () => {
    if (started) pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && started) pause()
  })
  function controlKey(e: KeyboardEvent) {
    if (e.code) return e.code
    if (e.key === ' ') return 'Space'
    if (e.key === 'Shift') return 'ShiftLeft'
    return e.key.length === 1 ? 'Key' + e.key.toUpperCase() : e.key
  }
  window.addEventListener('keydown', (e) => {
    if (menu.open || e.metaKey || e.ctrlKey || e.altKey) return
    const code = controlKey(e)
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault()
      if (!e.repeat) pause()
      return
    }
    if (
      ![
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'ShiftLeft',
        'ShiftRight',
      ].includes(code)
    )
      return
    e.preventDefault()
    if (!started) begin()
    keys.add(code)
  })
  window.addEventListener('keyup', (e) => keys.delete(controlKey(e)))
  canvas.onpointerdown = (e) => {
    if (menu.open) return
    if (!started) begin()
    canvas.setPointerCapture(e.pointerId)
    touches.add(e.pointerId)
    if (pointer !== undefined) return
    pointer = e.pointerId
    x = e.clientX
    y = e.clientY
    stick.style.left = x + 'px'
    stick.style.top = y + 'px'
    knob.style.transform = ''
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== pointer) return
    steer = clamp((e.clientX - x) / 58, -1, 1)
    lift = clamp((y - e.clientY) / 58, -1, 1)
    stick.hidden = Math.hypot(steer, lift) < 0.05
    knob.style.transform = `translate(${steer * 34}px,${-lift * 34}px)`
  }
  canvas.onlostpointercapture = (e) => {
    touches.delete(e.pointerId)
    if (e.pointerId === pointer) {
      pointer = undefined
      steer = lift = 0
      stick.hidden = true
    }
  }
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  return {
    get started() {
      return started
    },
    get paused() {
      return menu.open
    },
    get turn() {
      return clamp(steer + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), -1, 1)
    },
    get pitch() {
      return (
        (invert.checked ? -1 : 1) * clamp(lift + held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'), -1, 1)
      )
    },
    get boost() {
      return keys.has('Space') || touches.size > 1
    },
    get slow() {
      return held('ShiftLeft', 'ShiftRight')
    },
    get music() {
      return music.valueAsNumber / 100
    },
    get animals() {
      return animals.valueAsNumber / 100
    },
  }
}
