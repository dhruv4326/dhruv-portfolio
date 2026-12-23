import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

// Apple-style "liquid glass": a frosted panel whose rim bends the page behind it, like a thick lens.
// The bending uses an SVG filter inside backdrop-filter, which only Chromium draws. Other browsers keep
// the plain frosted glass from styles.css.
const CAN_BEND = 'chrome' in window

/** A picture whose red and green say how far to shift each pixel: nothing in the middle, most at the rim. */
function lensMap(width: number, height: number, radius: number, rim: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return ''
  const image = context.createImageData(width, height)
  const r = Math.min(radius, width / 2, height / 2)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2
      const py = y + 0.5 - height / 2
      const qx = Math.abs(px) - (width / 2 - r)
      const qy = Math.abs(py) - (height / 2 - r)
      const inCorner = qx > 0 && qy > 0
      const length = inCorner ? Math.hypot(qx, qy) || 1 : 1
      const depth = inCorner ? r - length : r - Math.max(qx, qy) // distance from the edge
      const nx = (inCorner ? qx / length : qx > qy ? 1 : 0) * Math.sign(px)
      const ny = (inCorner ? qy / length : qx > qy ? 0 : 1) * Math.sign(py)
      const bend = depth < rim ? (1 - Math.max(depth, 0) / rim) ** 2 : 0
      const i = (y * width + x) * 4
      image.data[i] = 128 - nx * bend * 127
      image.data[i + 1] = 128 - ny * bend * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

type Props = { className: string; children: ReactNode; radius: number; rim?: number; blur?: number }

export default function Glass({ className, children, radius, rim = 44, blur = 12 }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const id = `glass-${useId().replace(/\W/g, '')}`
  const [lens, setLens] = useState({ width: 0, height: 0, map: '' })

  useLayoutEffect(() => {
    const element = box.current
    if (!CAN_BEND || !element) return
    const measure = () => {
      const width = element.offsetWidth
      const height = element.offsetHeight
      if (!width || !height) return // hidden
      setLens((old) =>
        old.width === width && old.height === height ? old : { width, height, map: lensMap(width, height, radius, rim) },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [radius, rim])

  return (
    <div ref={box} className={`glass ${className}`} style={{ borderRadius: radius }}>
      {lens.map && (
        <svg className="glass-filter" aria-hidden="true">
          <filter id={id} x="0" y="0" width={lens.width} height={lens.height} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="soft" />
            <feImage href={lens.map} width={lens.width} height={lens.height} result="map" />
            <feDisplacementMap in="soft" in2="map" scale="130" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      <span className="glass-pane" aria-hidden="true" style={lens.map ? { backdropFilter: `url(#${id}) saturate(1.7)` } : undefined} />
      {children}
    </div>
  )
}
