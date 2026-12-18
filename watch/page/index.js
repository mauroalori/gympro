import { push } from '@zos/router'
import { DATA } from './data'
import { text, button, ACCENT, MUTED, PAD, scrollable, safe } from './ui'

// Elegir el día de la rutina
Page({
  build: safe(function () {
    scrollable()
    let y = PAD + 10
    text(y, 44, 'GymPro', 34, ACCENT)
    y += 44
    text(y, 30, DATA.routine, 20, MUTED)
    y += 42
    DATA.days.forEach((d, i) => {
      const label = (DATA.next === i ? '▶ ' : '') + d.name
      button(y, 64, label, () => push({ url: 'page/day', params: JSON.stringify({ d: i }) }))
      y += 76
    })
    text(y, 50, `Datos del ${DATA.generated}`, 18, MUTED)
  }),
})
