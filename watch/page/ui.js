import * as hmUI from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { setScrollMode, SCROLL_MODE_FREE } from '@zos/page'

export const { width: W, height: H } = getDeviceInfo()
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

/** páginas más altas que la pantalla: scroll vertical libre */
export function scrollable() {
  try {
    setScrollMode({ mode: SCROLL_MODE_FREE })
  } catch (e) {}
}
