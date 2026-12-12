// The light and dark toggle puts `.dark` on <html> and keeps the choice under the key of the
// Joinery colour scheme, so the guide shows the same choice. It also gives the scheme to the live
// demo in its frame (the guide, on the same origin): `data-scheme` on the root of the frame sets
// the scheme of the guide (docs-app/app/color-scheme.ts).
const SCHEME_KEY = 'joinery-color-scheme'
const root = document.documentElement
const demo = document.querySelector('[data-site-demo]')

function showDemoScheme(dark) {
  try {
    demo?.contentDocument?.documentElement.setAttribute('data-scheme', dark ? 'dark' : 'light')
  } catch {
    // The frame is of another origin: it keeps the scheme of the system.
  }
}

function showScheme(dark) {
  root.classList.toggle('dark', dark)
  for (const toggle of document.querySelectorAll('[data-site-scheme-toggle]')) {
    toggle.setAttribute('aria-pressed', String(dark))
  }
  showDemoScheme(dark)
}

showScheme(root.classList.contains('dark'))
demo?.addEventListener('load', () => showDemoScheme(root.classList.contains('dark')))

for (const toggle of document.querySelectorAll('[data-site-scheme-toggle]')) {
  toggle.addEventListener('click', () => {
    const dark = !root.classList.contains('dark')
    try {
      localStorage.setItem(SCHEME_KEY, dark ? 'dark' : 'light')
    } catch {
      // Storage is off: the choice lasts until the page closes.
    }
    showScheme(dark)
  })
}
