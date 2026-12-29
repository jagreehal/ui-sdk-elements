const canvas = document.querySelector<HTMLCanvasElement>("#scope")!
const pen = canvas.getContext("2d")!
const wave = new Float32Array(2048)
const bins = new Uint8Array(1024)
let quiet = 0
let lastLevel = 0

/** Draws the output. Once it has been silent for a second the picture can't change, so it stops drawing. */
export function drawScope(analyser: AnalyserNode | undefined, showLevel: (percent: number) => void) {
  let sum = 0
  if (analyser) {
    analyser.getFloatTimeDomainData(wave)
    for (const x of wave) sum += x * x
  }
  const resized = canvas.width !== Math.round(canvas.clientWidth * (devicePixelRatio || 1))
  quiet = sum < 1e-7 && !resized ? quiet + 1 : 0
  if (quiet > 34) return

  const ratio = devicePixelRatio || 1
  const { clientWidth: w, clientHeight: h } = canvas
  if (resized) {
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }
  pen.setTransform(ratio, 0, 0, ratio, 0, 0)
  pen.clearRect(0, 0, w, h)
  const accent = getComputedStyle(canvas).getPropertyValue("--ds-accent").trim()

  if (analyser) analyser.getByteFrequencyData(bins)
  const bars = 48
  const barWidth = w / bars
  pen.fillStyle = accent
  for (let i = 0; i < bars; i++) {
    const v = bins[Math.floor(((i / bars) ** 2 * bins.length) / 2)]! / 255
    pen.globalAlpha = 0.12 + v * 0.35
    pen.fillRect(i * barWidth + 1, h - v * h * 0.9, barWidth - 2, v * h * 0.9)
  }
  pen.globalAlpha = 1
  pen.strokeStyle = accent
  pen.lineWidth = 2
  pen.beginPath()
  for (const [i, sample] of wave.entries()) pen.lineTo((i / (wave.length - 1)) * w, h / 2 - sample * h * 0.42)
  pen.stroke()

  const now = performance.now()
  if (now - lastLevel > 100) {
    lastLevel = now
    const db = 20 * Math.log10(Math.sqrt(sum / wave.length) || 1e-6)
    showLevel(Math.max(0, Math.min(100, Math.round(((db + 42) / 42) * 100))))
  }
}
