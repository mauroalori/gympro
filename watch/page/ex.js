import * as hmUI from '@zos/ui'
import { Vibrator, VIBRATOR_SCENE_STRONG_REMINDER, VIBRATOR_SCENE_SHORT_MIDDLE } from '@zos/sensor'
import { setPageBrightTime, pauseDropWristScreenOff, resetDropWristScreenOff, setWakeUpRelaunch } from '@zos/display'
import { DATA } from './data'
import { text, button, setText, W, PAD, ACCENT, MUTED, INK, scrollable, safe } from './ui'

const REST = 90
// aviso suave cuando pasó 1 minuto de descanso
const WARN_AT = 60

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// Un ejercicio: objetivo, contador de series y descanso de 90 s con vibración
Page({
  onInit(params) {
    let p = { d: 0, e: 0 }
    try {
      p = JSON.parse(params)
    } catch (e) {}
    this.ex = DATA.days[p.d].ex[p.e]
    this.set = 1
    this.endAt = 0
    this.timer = null
    try {
      this.vib = new Vibrator()
    } catch (e) {
      this.vib = { start() {}, stop() {} }
    }
    // que la pantalla no se apague mientras entrenás
    try {
      setPageBrightTime({ brightTime: 10 * 60 * 1000 })
      pauseDropWristScreenOff({ duration: 0 })
      setWakeUpRelaunch({ relaunch: true })
    } catch (e) {}
  },
  build: safe(function () {
    scrollable()
    const ex = this.ex
    let y = PAD
    text(y, 76, ex.name, 26, INK)
    y += 80
    if (ex.target) {
      text(y, 40, ex.target, 30, ACCENT)
      y += 44
    }
    if (ex.cue) {
      text(y, 96, ex.cue, 18, MUTED)
      y += 100
    }
    this.setLabel = text(y, 40, 'Serie 1', 26, INK, hmUI.align.CENTER_H)
    y += 44
    this.clock = text(y, 90, fmt(REST), 72, MUTED, hmUI.align.CENTER_H)
    y += 96
    this.main = button(y, 70, 'Serie hecha', () => this.done(), { color: ACCENT, press: 0xa8c92a, ink: 0x000000, size: 28 })
    y += 82
    const half = (W - PAD * 2 - 12) / 2
    button(y, 60, '+30 s', () => this.add(30), { w: half })
    button(y, 60, 'Saltar', () => this.stop(true), { x: PAD + half + 12, w: half })
  }),
  done() {
    // terminaste una serie: arranca el descanso
    this.set += 1
    setText(this.setLabel, `Descanso · después serie ${this.set}`)
    this.startAt = Date.now()
    this.warned = false
    this.endAt = this.startAt + REST * 1000
    this.tick()
    if (!this.timer) this.timer = setInterval(() => this.tick(), 500)
  },
  add(s) {
    if (this.endAt) {
      this.endAt += s * 1000
      this.tick()
    }
  },
  tick() {
    const left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000))
    setText(this.clock, fmt(left))
    if (!this.warned && left > 0 && Date.now() - this.startAt >= WARN_AT * 1000) {
      this.warned = true
      try {
        this.vib.start({ mode: VIBRATOR_SCENE_SHORT_MIDDLE })
      } catch (e) {}
    }
    if (left === 0) {
      try {
        this.vib.start({ mode: VIBRATOR_SCENE_STRONG_REMINDER })
      } catch (e) {}
      this.stop(false)
    }
  },
  stop(skipped) {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.endAt = 0
    setText(this.clock, skipped ? fmt(REST) : '¡Dale!')
    setText(this.setLabel, `Serie ${this.set}`)
  },
  onDestroy() {
    if (this.timer) clearInterval(this.timer)
    try {
      this.vib.stop()
      resetDropWristScreenOff()
      setWakeUpRelaunch({ relaunch: false })
    } catch (e) {}
  },
})
