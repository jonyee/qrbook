import './style.css'
import sampleUrl from './sample.svg?inline'
import { downloadCard, drawPage, giftCode } from './card.js'

const byId = id => document.getElementById(id)
const editor = byId('editor')
const fileInput = byId('cover')
const drop = byId('drop')
const link = byId('link')
const message = byId('message')
const download = byId('download')
const sample = new Image()
sample.src = sampleUrl
let cover
let side = 'outside'
let code
let pendingImage

function card() {
  return {
    paper: byId('paper').value,
    cover: cover ?? sample,
    code,
    message: message.value.trim(),
  }
}

function render(nextSide = side) {
  side = nextSide
  const outside = side === 'outside'
  byId('outside').setAttribute('aria-pressed', outside)
  byId('inside').setAttribute('aria-pressed', !outside)
  const [left, right] = document.querySelectorAll('figcaption span')
  left.textContent = outside ? 'Back cover' : 'Gift QR code'
  right.textContent = outside ? 'Front cover' : 'Personal message'
  byId('preview').setAttribute('aria-label', `${left.textContent} on the left, ${right.textContent} on the right`)
  byId('pdf-error').textContent = ''
  try {
    drawPage(byId('preview'), card(), side, true)
    if (!outside) byId('message-error').textContent = ''
  } catch (error) {
    if (outside) throw error
    byId('message-error').textContent = error.message
  }
}

function setCover(image, name) {
  if (cover) URL.revokeObjectURL(cover.src)
  cover = image
  byId('thumbnail').hidden = !cover
  drop.querySelector('svg').toggleAttribute('hidden', Boolean(cover))
  byId('upload').hidden = Boolean(cover)
  byId('filename').hidden = !cover
  byId('sample').hidden = Boolean(cover)
  byId('remove').hidden = !cover
  if (cover) {
    byId('thumbnail').src = cover.src
    byId('filename').textContent = name
    byId('formats').textContent = 'Choose or paste a different image'
  } else {
    byId('thumbnail').removeAttribute('src')
    byId('filename').textContent = ''
    byId('formats').textContent = 'JPG, PNG, or WebP'
  }
  byId('cover-error').textContent = ''
  render('outside')
}

async function chooseCover(file) {
  if (!file) return
  const image = new Image()
  pendingImage = image
  download.disabled = true
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('Choose a JPG, PNG, or WebP image.')
    }
    image.src = URL.createObjectURL(file)
    await image.decode()
    if (pendingImage === image) setCover(image, file.name)
  } catch (error) {
    if (pendingImage === image) {
      byId('cover-error').textContent = `Could not load this cover. ${error.message}`
    }
  } finally {
    if (image !== cover && image.src) URL.revokeObjectURL(image.src)
    if (pendingImage === image) {
      pendingImage = undefined
      download.disabled = false
    }
  }
}

function updateCode() {
  try {
    code = giftCode(link.value)
    byId('link-error').textContent = ''
  } catch (error) {
    code = undefined
    byId('link-error').textContent = error.message
  }
}

byId('guide').onclick = () => document.querySelector('dialog').showModal()
byId('outside').onclick = () => render('outside')
byId('inside').onclick = () => render('inside')
byId('paper').onchange = () => render()
fileInput.onchange = () => {
  chooseCover(fileInput.files[0])
  fileInput.value = ''
}
document.addEventListener('paste', event => {
  if (!event.clipboardData || document.querySelector('dialog').open) return
  const image = Array.from(event.clipboardData.files).find(file => file.type.startsWith('image/'))
  if (!image) return
  event.preventDefault()
  chooseCover(image)
})
drop.ondragover = event => {
  event.preventDefault()
  drop.classList.add('dragging')
}
drop.ondragleave = () => drop.classList.remove('dragging')
drop.ondrop = event => {
  event.preventDefault()
  drop.classList.remove('dragging')
  chooseCover(event.dataTransfer.files[0])
}
byId('remove').onclick = () => {
  pendingImage = undefined
  download.disabled = false
  setCover(undefined)
  fileInput.focus()
}
link.oninput = () => {
  updateCode()
  if (!link.value) byId('link-error').textContent = ''
  render('inside')
}
message.oninput = () => {
  byId('count').textContent = `${message.value.length} / ${message.maxLength}`
  render('inside')
}

editor.onsubmit = async event => {
  event.preventDefault()
  if (download.disabled) return
  updateCode()
  if (!cover || byId('cover-error').textContent) {
    render('outside')
    byId('cover-error').textContent ||= 'Choose your book cover to replace the sample.'
    fileInput.focus()
    return
  }
  if (!code || byId('message-error').textContent) {
    render('inside')
    if (!code) return link.focus()
    if (byId('message-error').textContent) return message.focus()
  }

  download.disabled = true
  download.querySelector('span').textContent = 'Preparing PDF...'
  byId('pdf-error').textContent = ''
  const details = card()
  try {
    await document.fonts.ready
    downloadCard(details)
  } catch (error) {
    byId('pdf-error').textContent = `Could not create the PDF. ${error.message}`
  } finally {
    download.querySelector('span').textContent = 'Download PDF'
    download.disabled = false
  }
}

try {
  await Promise.all([sample.decode(), document.fonts.ready])
  render()
  download.disabled = false
} catch (error) {
  byId('pdf-error').textContent = `Could not load the preview. ${error.message}`
}
