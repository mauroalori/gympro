import * as hmUI from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { setScrollMode, SCROLL_MODE_FREE } from '@zos/page'

let info = {}
try {
  info = getDeviceInfo() || {}
} catch (e) {}
// Bip 6: 390×450 si el sistema no devuelve el tamaño
export const W = info.width || 390
export const H = info.height || 450
export const PAD = Math.round(W * 0.08)
export const ACCENT = 0xd7ff3a
export const INK = 0xffffff
export const MUTED = 0x9aa3ad
export const BTN = 0x262b31
export const BTN_PRESS = 0x3a4048

export function text(y, h, str, size, color = INK, align = hmUI.align.LEFT) {
  return hmUI.createWidget(hmUI.widget.TEXT, {
    x: PAD,
    y,
    w: W - PAD * 2,
    h,
    text: str,
    text_size: size,
    color,
    align_h: align,
    align_v: hmUI.align.CENTER_V,
    text_style: hmUI.text_style.WRAP,
  })
}

export function button(y, h, label, onClick, opts = {}) {
  const x = opts.x !== undefined ? opts.x : PAD
  const w = opts.w !== undefined ? opts.w : W - PAD * 2
  return hmUI.createWidget(hmUI.widget.BUTTON, {
    x,
    y,
    w,
    h,
    radius: Math.round(h / 2.5),
    normal_color: opts.color || BTN,
    press_color: opts.press || BTN_PRESS,
    color: opts.ink !== undefined ? opts.ink : INK,
    text_size: opts.size || 26,
    text: label,
    click_func: onClick,
  })
}

export function setText(widget, str) {
  widget.setProperty(hmUI.prop.MORE, { text: str })
}

/** Si algo falla al armar la página, muestra el error en pantalla en vez de dejarla en negro */
export function safe(fn) {
  return function (...args) {
    try {
      return fn.apply(this, args)
    } catch (e) {
      try {
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: 10,
          y: 60,
          w: W - 20,
          h: H - 80,
          text: 'Error: ' + (e && e.message ? e.message : String(e)) + '\n' + ((e && e.stack) || ''),
          text_size: 18,
          color: 0xff5555,
          text_style: hmUI.text_style.WRAP,
        })
      } catch (e2) {}
      console.log('GymPro error: ' + e + ' ' + ((e && e.stack) || ''))
    }
  }
}

/** páginas más altas que la pantalla: scroll vertical libre */
export function scrollable() {
  try {
    setScrollMode({ mode: SCROLL_MODE_FREE })
  } catch (e) {}
}
