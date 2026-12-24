// The language: the button remembers the choice. A first visit goes to the language of the browser, when the wiki has it.
const here = document.documentElement.dataset.language
const words = JSON.parse(document.body.dataset.words)
const root = here === 'en' ? '' : '../'
const saved = {
  get: () => { try { return localStorage.getItem('language') } catch { return here } },
  set: language => { try { localStorage.setItem('language', language) } catch {} }
}
const links = [...document.querySelectorAll('.languages a')]
for (const link of links) {
  link.addEventListener('click', () => {
    saved.set(link.dataset.language)
    link.hash = location.hash
  })
}
if (here === 'en' && !saved.get()) {
  const wanted = (navigator.languages ?? []).map(code => code.slice(0, 2)).find(code => links.some(link => link.dataset.language === code))
  if (wanted) saved.set(wanted)
  if (wanted && wanted !== here) location.replace(links.find(link => link.dataset.language === wanted).href + location.hash)
}
const picker = document.querySelector('.languages')
addEventListener('click', event => { if (!picker.contains(event.target)) picker.open = false })
addEventListener('keydown', event => { if (event.key === 'Escape') picker.open = false })

// On a phone the list of pages starts closed.
const menu = document.querySelector('.menu')
const narrow = matchMedia('(max-width: 60rem)')
const fold = () => { menu.open = !narrow.matches }
narrow.addEventListener('change', fold)
fold()

// Copy buttons on the scripts.
for (const box of document.querySelectorAll('.code')) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = words.copy
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(box.querySelector('code').textContent)
      button.textContent = words.copied
    } catch {
      getSelection().selectAllChildren(box.querySelector('code'))
      button.textContent = words.press
    }
    setTimeout(() => { button.textContent = words.copy }, 2000)
  })
  box.querySelector('figcaption').append(button)
}

// The Convergence Engine, layer by layer.
const builder = document.querySelector('#builder')
if (builder) {
  const { layers, names } = JSON.parse(document.querySelector('#engine-data').textContent)
  const [levels, tiles, told, legend] = ['.layers', '.tiles', '.told', '.legend ul'].map(s => builder.querySelector(s))
  const image = kind => `<img src="${root}img/tile-${kind}.png" alt="" width="64" height="64">`
  const point = kind => {
    told.textContent = names[kind]
    for (const tile of tiles.children) tile.classList.toggle('same', tile.dataset.kind === kind)
  }
  const show = number => {
    [...levels.children].forEach((button, i) => button.setAttribute('aria-pressed', i === number))
    const blocks = layers[number].flat()
    tiles.replaceChildren(...blocks.map(kind => {
      const tile = document.createElement('button')
      tile.type = 'button'
      tile.dataset.kind = kind
      tile.setAttribute('aria-label', names[kind])
      tile.innerHTML = image(kind)
      for (const event of ['pointerenter', 'focus', 'click']) tile.addEventListener(event, () => point(kind))
      return tile
    }))
    const count = {}
    for (const kind of blocks) if (kind !== 'air') count[kind] = (count[kind] ?? 0) + 1
    legend.innerHTML = Object.entries(count).sort((a, b) => a[1] - b[1])
      .map(([kind, n]) => `<li>${image(kind)}<span>${n} × ${names[kind]}</span></li>`).join('')
    told.textContent = words.point
  }
  layers.forEach((_, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = (i === 0 ? words.floor : i === layers.length - 1 ? words.roof : words.layer).replace('{n}', i + 1)
    button.addEventListener('click', () => show(i))
    levels.append(button)
  })
  show(2)
}

// The core on the home page: the same three spirals the Engine shows in the game.
const canvas = document.querySelector('#core')
if (canvas) {
  const pen = canvas.getContext('2d')
  const forces = [[245, 167, 66], [196, 139, 245], [98, 208, 245]]
  const sparks = 14, cx = 186, cy = 60
  const stars = Array.from({ length: 70 }, (_, i) => [(i * 73) % 256, (i * 47) % 128, 0.15 + ((i * 31) % 10) / 22])
  const square = (x, y, size, [r, g, b], alpha) => {
    pen.fillStyle = `rgba(${r},${g},${b},${alpha})`
    pen.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), Math.round(size), Math.round(size))
  }
  const draw = time => {
    pen.globalCompositeOperation = 'source-over'
    pen.fillStyle = '#120d2e'
    pen.fillRect(0, 0, 256, 128)
    for (const [x, y, light] of stars) square(x, y, 1, [214, 205, 255], light)
    pen.globalCompositeOperation = 'lighter'
    forces.forEach((color, force) => {
      for (let spark = 0; spark < sparks; spark++) {
        const path = (spark / sparks + time / 9) % 1
        const angle = 2 * Math.PI * (force / 3 + path * 1.25 + time / 14)
        const reach = 74 * (1 - path)
        const x = cx + reach * Math.cos(angle)
        const y = cy + reach * 0.42 * Math.sin(angle) + (force - 1) * 30 * (1 - path)
        square(x, y, 2 + 5 * (1 - path), color, Math.min(1, path * 5) * 0.9)
      }
    })
    const beat = Math.sin(time * 2)
    square(cx, cy, 27 + beat, forces[0], 0.28)
    square(cx, cy, 21 + beat, forces[1], 0.5)
    square(cx, cy, 13, [255, 252, 240], 1)
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(3)
  } else {
    let last = 0
    const loop = now => {
      if (now - last > 40) { draw(now / 1000); last = now }
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }
}
