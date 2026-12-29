const puppeteer = require('puppeteer')
const fs = require('fs')

const W = 1200, H = 630
const wordmark = fs.readFileSync('/tmp/wm_clean.svg', 'utf8')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0E1B1A"/>
      <stop offset="0.55" stop-color="#122624"/>
      <stop offset="1" stop-color="#0B1514"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g fill="none" stroke="#49BADF" stroke-opacity="0.18">
    <path d="M-120 520 Q 220 360 560 500 T 1320 420" stroke-width="2"/>
    <path d="M-120 580 Q 260 420 620 560 T 1320 480" stroke-width="1.5"/>
    <path d="M-120 60 Q 240 200 540 120 T 1320 240" stroke-width="2"/>
    <path d="M-120 20 Q 280 180 600 110 T 1320 220" stroke-width="1.5"/>
  </g>
  <g transform="translate(110,140)">${wordmark.split('</svg>')[0].replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>
  <text x="110" y="400" font-family="Archivo, 'DejaVu Sans', Arial, sans-serif" font-size="104" font-weight="800" fill="#E7F0EF" letter-spacing="-1">Oxiverse</text>
  <text x="114" y="462" font-family="'IBM Plex Mono', monospace" font-size="34" fill="#93C5C2" letter-spacing="4">PRIVACY-FIRST · SOURCE-AVAILABLE</text>
  <rect x="110" y="512" width="260" height="4" fill="#49BADF"/>
  <text x="114" y="570" font-family="'IBM Plex Mono', monospace" font-size="24" fill="#7E9B98">search · browser · infrastructure, without tracking</text>
</svg>`

fs.writeFileSync('/tmp/og.svg', svg)

;(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 })
  await page.setContent(svg, { waitUntil: 'load' })
  await page.screenshot({ path: 'public/og-image.png' })
  await browser.close()
  console.log('written')
})()