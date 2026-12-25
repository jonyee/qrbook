import QRCode from 'qrcode'
import { jsPDF } from 'jspdf'

// Page coordinates are PDF points, 72 per inch.
export const paperSizes = {
  letter: [792, 612],
  a4: [297 * 72 / 25.4, 210 * 72 / 25.4],
}
const printScale = 300 / 72

export function giftCode(value) {
  const link = value.trim()
  if (!/^https?:\/\/[^\s]+$/i.test(link) || !URL.canParse(link)) {
    throw new Error('Enter a complete gift link starting with https:// or http://.')
  }
  // A version 40 QR code at medium error correction holds 2,331 bytes.
  if (new TextEncoder().encode(link).length > 2331) {
    throw new Error('This link is too long for a QR code. Check that you pasted only the gift link.')
  }
  const { modules } = QRCode.create([{ data: link, mode: 'byte' }], { errorCorrectionLevel: 'M' })
  return { link, modules }
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function wrapLines(text, fits) {
  const lines = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/)) {
      if (!word) continue
      if (line && !fits(`${line} ${word}`)) {
        lines.push(line)
        line = ''
      }
      if (fits(word)) {
        line += (line ? ' ' : '') + word
      } else {
        for (const { segment } of graphemes.segment(word)) {
          if (line && !fits(line + segment)) {
            lines.push(line)
            line = ''
          }
          line += segment
        }
      }
    }
    lines.push(line)
  }
  return lines
}

function drawMessage(ctx, text, panel, height) {
  const width = panel - 90
  for (let size = 22; size >= 11; size--) {
    ctx.font = `${size}px "Lora Variable", Georgia, serif`
    const lines = wrapLines(text, line => ctx.measureText(line).width <= width)
    const spacing = size * 1.5
    if (lines.length * spacing > height - 90) continue
    const top = (height - (lines.length - 1) * spacing) / 2
    ctx.fillStyle = '#292435'
    lines.forEach((line, i) => ctx.fillText(line, panel * 1.5, top + i * spacing))
    return
  }
  throw new Error('Your note needs fewer lines. Shorten it or remove some line breaks.')
}

function drawMatrix(ctx, modules, x, y, scale) {
  // Use whole pixels for each square and keep four squares clear on every side.
  const unit = Math.floor(228 * printScale / (modules.size + 8)) * scale / printScale
  const left = Math.round(x * scale - unit * modules.size / 2)
  const top = Math.round(y * scale - unit * modules.size / 2)
  const edges = Array.from({ length: modules.size + 1 }, (_, i) => Math.round(i * unit))
  ctx.save()
  ctx.resetTransform()
  ctx.fillStyle = 'black'
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) {
        ctx.fillRect(left + edges[col], top + edges[row],
          edges[col + 1] - edges[col], edges[row + 1] - edges[row])
      }
    }
  }
  ctx.restore()
}

function drawCode(ctx, { link, modules }, panel, height, scale) {
  // Reserve 228 points for the QR code and 36 for its caption.
  const linkSpace = height - 228 - 36 - 60
  for (let size = 10; size >= 6; size--) {
    ctx.font = `${size}px monospace`
    const lines = wrapLines(link, line => ctx.measureText(line).width <= panel - 64)
    const spacing = size * 1.3
    if (lines.length * spacing > linkSpace) continue

    const x = panel / 2
    const y = (height - 36 - lines.length * spacing) / 2
    drawMatrix(ctx, modules, x, y, scale)
    ctx.fillStyle = '#494455'
    lines.forEach((line, i) => ctx.fillText(line, x, y + 150 + (i + 0.5) * spacing))
    ctx.font = '16px "Lora Variable", Georgia, serif'
    ctx.fillStyle = '#292435'
    ctx.fillText('Scan to redeem your ebook', x, y + 132)
    return
  }
  throw new Error('The gift link is too long to print. Check that you pasted only the gift link.')
}

export function drawPage(canvas, { paper, cover, code, message }, side, preview) {
  const [width, height] = paperSizes[paper]
  const panel = width / 2
  const scale = preview ? 2 : printScale
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.scale(scale, scale)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '16px "DM Sans Variable", sans-serif'
  ctx.fillStyle = '#787385'

  if (side === 'outside') {
    const ratio = Math.min((panel - 36) / cover.width, (height - 36) / cover.height)
    const w = cover.width * ratio
    const h = cover.height * ratio
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(cover, panel * 1.5 - w / 2, (height - h) / 2, w, h)
    ctx.font = '11px "DM Sans Variable", sans-serif'
    ctx.fillText('Made with github.com/jonyee/qrbook', panel / 2, height - 40)
    return
  }

  if (!code && preview) ctx.fillText('Your QR code will appear here', panel / 2, height / 2)
  if (!message && preview) ctx.fillText('Your message will appear here', panel * 1.5, height / 2)
  if (code) drawCode(ctx, code, panel, height, scale)
  if (message) drawMessage(ctx, message, panel, height)
}

export function downloadCard(card) {
  const format = paperSizes[card.paper]
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format, compress: true })
  pdf.viewerPreferences({ Duplex: 'DuplexFlipShortEdge', PrintScaling: 'None' })
  const canvas = document.createElement('canvas')
  drawPage(canvas, card, 'outside', false)
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.97), 'JPEG', 0, 0, ...format)
  pdf.addPage(format, 'landscape')
  drawPage(canvas, card, 'inside', false)
  pdf.addImage(canvas, 'PNG', 0, 0, ...format, undefined, 'FAST')
  pdf.save('qrbook.pdf')
}
