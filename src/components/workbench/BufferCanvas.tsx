import {
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { PixelBuffer } from '../../engine/types'
import { drawBufferToCanvas } from '../../lib/imageIo'

interface BufferCanvasProps {
  buffer: PixelBuffer
  scale: number
  onHoverPixel?: (x: number, y: number) => void
  onHoverLeave?: () => void
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function BufferCanvas({
  buffer,
  scale,
  onHoverPixel,
  onHoverLeave,
  ariaLabel,
  className,
  style,
}: BufferCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) drawBufferToCanvas(canvas, buffer)
  }, [buffer])

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!onHoverPixel) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * buffer.width)
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * buffer.height)
    if (x >= 0 && x < buffer.width && y >= 0 && y < buffer.height) {
      onHoverPixel(x, y)
    }
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={{
        width: `${buffer.width * scale}px`,
        height: `${buffer.height * scale}px`,
        imageRendering: scale > 1.25 ? 'pixelated' : 'auto',
        display: 'block',
        ...style,
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={onHoverLeave}
    />
  )
}
