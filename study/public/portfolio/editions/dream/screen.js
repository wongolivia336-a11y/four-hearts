'use strict'

const $ = selector => document.querySelector(selector)
const home = $('#start')
const film = $('#film')
const screenDialog = $('#screen')
const notes = $('#notes')
const short = $('#short')
const score = $('#score')
const reader = $('#reader')
const book = $('#notebook')
const host = window.frameElement
let previous = home
let timer

// The host language can change during a screening. Keep the frame and the playhead.
const labels = Array.from(document.querySelectorAll('[data-en]'), node => [node, node.textContent])
const names = [
  ['.top','Extras'], ['.cover','Screening'], ['#reader .close','Close story'], ['#reader nav','Parts'],
  ['#notebook','Storyboards'], ['#notebook .close','Close sketches'], ['#score','Listen to Étude'],
  ['#short','Screening notes'], ['#film','A Dream on Record'], ['#screen','Film player'], ['#screen .close','Exit film']
].map(([selector,en]) => [$(selector),en,$(selector).getAttribute('aria-label')])
const languageSource = host?.ownerDocument.documentElement
function localize() {
  const english = languageSource?.lang.startsWith('en') ?? false
  document.documentElement.lang = english ? 'en' : 'zh-CN'
  for (const [node,original] of labels) node.textContent = english ? node.dataset.en : original
  for (const [node,en,zh] of names) node.setAttribute('aria-label', english ? en : zh)
  film.textTracks[0].mode = english ? 'showing' : 'disabled'
}
localize()
if (languageSource) {
  const observer = new MutationObserver(localize)
  observer.observe(languageSource, { attributes:true, attributeFilter:['lang'] })
  window.addEventListener('pagehide', () => observer.disconnect(), { once:true })
}

function showControls() {
  clearTimeout(timer)
  screenDialog.classList.remove('rest')
  if (!film.paused) timer = setTimeout(() => screenDialog.classList.add('rest'), 2400)
}
function watch(at = 0, from = home) {
  previous = from
  short.pause()
  score.pause()
  $('#failure').hidden = true
  if (!screenDialog.open) screenDialog.showModal()
  if (film.error) film.load()
  film.currentTime = at
  film.play().catch(error => {
    if (!['NotAllowedError','AbortError'].includes(error.name)) $('#failure').hidden = false
  })
  showControls()
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close()
}
$('#read').onclick = () => reader.showModal()
$('#pages').onclick = () => {
  book.showModal()
  score.preload = 'metadata'
}
book.onclose = () => score.pause()
for (const button of document.querySelectorAll('[data-to]')) {
  button.onclick = () => document.getElementById(button.dataset.to).scrollIntoView({block:'start'})
}
for (const cue of document.querySelectorAll('[data-at]')) {
  cue.onclick = event => {
    event.preventDefault()
    watch(Number(cue.dataset.at), cue)
  }
}

home.onclick = () => watch()
screenDialog.onclose = () => {
  film.pause()
  clearTimeout(timer)
  screenDialog.classList.remove('rest')
  previous.focus({preventScroll:true})
}
for (const name of ['pointermove','pointerdown','keydown']) screenDialog.addEventListener(name,showControls)
for (const name of ['play','pause','ended']) film.addEventListener(name,showControls)
film.onerror = () => { $('#failure').hidden = false }

// Load one 32-second edit on demand. All chapter links point into the same feature.
$('.diary').onclick = () => {
  const source = matchMedia('(orientation:portrait)').matches ? 'notes-portrait.mp4' : 'notes.mp4'
  if (short.getAttribute('src') !== source) short.src = source
  $('#download').href = source
  notes.showModal()
  short.currentTime = 0
  short.play().catch(() => { short.controls = true })
}
notes.onclose = () => short.pause()
$('#feature').onclick = () => watch(0, $('#feature'))
window.addEventListener('pagehide', () => {
  for (const media of [score, short, film]) media.pause()
})
// Native dialogs consume Escape in order. At the lake, return to the enclosing reader.
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !host || $('dialog[open]') || document.fullscreenElement) return
  event.preventDefault()
  const modal = host.closest('dialog')
  if (modal) modal.querySelector('header button')?.click()
  else host.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true }))
})
