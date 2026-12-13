import { push } from '@zos/router'
import { DATA } from './data'
import { text, button, MUTED, PAD, ACCENT, scrollable, safe } from './ui'

// Ejercicios del día con la sugerencia de peso
Page({
  onInit(params) {
    this.d = 0
    try {
      this.d = JSON.parse(params).d || 0
    } catch (e) {}
  },
  build: safe(function () {
    scrollable()
    const day = DATA.days[this.d]
    let y = PAD + 10
    text(y, 70, day.name, 30, ACCENT)
    y += 80
    day.ex.forEach((ex, i) => {
      button(y, 96, ex.name + (ex.target ? '\n' + ex.target : ''), () =>
        push({ url: 'page/ex', params: JSON.stringify({ d: this.d, e: i }) }), { size: 22 })
      y += 108
    })
    text(y, 60, 'Tocá un ejercicio para el timer', 18, MUTED)
  }),
})
