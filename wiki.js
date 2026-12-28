// The language: every link from outside opens the English page, which goes to the language chosen in the button or, before any
// choice, to the language of the browser.
const here = document.documentElement.dataset.language
const words = JSON.parse(document.body.dataset.words)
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
if (here === 'en') {
  const link = [saved.get(), ...(navigator.languages ?? [])].map(code => links.find(link => link.dataset.language === code?.slice(0, 2))).find(Boolean)
  if (link && link.dataset.language !== here) location.replace(link.href + location.hash)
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

// The core on the home page: three spirals, one for each craft.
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
