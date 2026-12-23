import { useSyncExternalStore } from 'react'
import type { PixelBuffer } from '../engine/types'
import {
  DEFAULT_TEST_IMAGE_PRESET_ID,
  findTestImagePreset,
  generateTestImage,
  type TestImagePresetId,
} from '../engine/testImages'
import { DEFAULT_OPERATION_ID, findOperation } from '../data/operations'
import {
  defaultParamsFor,
  executeOperation,
  type OperationParams,
  type OperationParamValue,
} from './operationExecutor'

export type { OperationParams, OperationParamValue } from './operationExecutor'

export type ViewMode = 'split' | 'side-by-side' | 'result'
export type RgbTuple = [number, number, number]

export interface HoverPixel {
  x: number
  y: number
  original: RgbTuple | null
  result: RgbTuple | null
}

export interface WorkbenchState {
  sourceImage: PixelBuffer | null
  sourcePresetId: TestImagePresetId | null
  sourceName: string
  secondaryImage: PixelBuffer | null
  secondaryPresetId: TestImagePresetId | null
  secondaryName: string
  resultImage: PixelBuffer | null
  processingTimeMs: number | null
  activeOperation: string
  params: OperationParams
  viewMode: ViewMode
  zoom: number
  zoomFit: boolean
  splitPosition: number
  hoverPixel: HoverPixel | null
}

const DEFAULT_SECONDARY_PRESET_ID: TestImagePresetId = 'geometric-mask'
const DEFAULT_SPLIT_POSITION = 0.5
const MIN_ZOOM = 0.1
const MAX_ZOOM = 8
const PARAM_DEBOUNCE_MS = 24

type Listener = () => void
const listeners = new Set<Listener>()

function now(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function presetName(id: TestImagePresetId): string {
  return findTestImagePreset(id)?.label ?? id
}

function readPixelAt(
  buffer: PixelBuffer | null,
  x: number,
  y: number,
): RgbTuple | null {
  if (!buffer) return null
  if (x < 0 || y < 0 || x >= buffer.width || y >= buffer.height) return null
  const index = (y * buffer.width + x) * 4
  return [buffer.data[index], buffer.data[index + 1], buffer.data[index + 2]]
}

function buildHoverPixel(
  x: number,
  y: number,
  source: PixelBuffer | null,
  result: PixelBuffer | null,
): HoverPixel | null {
  const original = readPixelAt(source, x, y)
  const resultPixel = readPixelAt(result, x, y)
  if (!original && !resultPixel) return null
  return { x, y, original, result: resultPixel }
}

function runOperation(
  source: PixelBuffer,
  secondary: PixelBuffer | null,
  operationId: string,
  params: OperationParams,
): { resultImage: PixelBuffer | null; processingTimeMs: number } {
  const start = now()
  try {
    const resultImage = executeOperation(source, secondary, operationId, params)
    return { resultImage, processingTimeMs: now() - start }
  } catch {
    return { resultImage: null, processingTimeMs: now() - start }
  }
}

function createInitialState(): WorkbenchState {
  const sourceImage = generateTestImage(DEFAULT_TEST_IMAGE_PRESET_ID)
  const secondaryImage = generateTestImage(DEFAULT_SECONDARY_PRESET_ID)
  const activeOperation = DEFAULT_OPERATION_ID
  const params = defaultParamsFor(activeOperation)
  const { resultImage, processingTimeMs } = runOperation(
    sourceImage,
    secondaryImage,
    activeOperation,
    params,
  )

  return {
    sourceImage,
    sourcePresetId: DEFAULT_TEST_IMAGE_PRESET_ID,
    sourceName: presetName(DEFAULT_TEST_IMAGE_PRESET_ID),
    secondaryImage,
    secondaryPresetId: DEFAULT_SECONDARY_PRESET_ID,
    secondaryName: presetName(DEFAULT_SECONDARY_PRESET_ID),
    resultImage,
    processingTimeMs,
    activeOperation,
    params,
    viewMode: 'split',
    zoom: 1,
    zoomFit: true,
    splitPosition: DEFAULT_SPLIT_POSITION,
    hoverPixel: null,
  }
}

let state: WorkbenchState = createInitialState()
let pendingRecompute: ReturnType<typeof setTimeout> | null = null

function emit(): void {
  listeners.forEach((listener) => listener())
}

function setState(partial: Partial<WorkbenchState>): void {
  state = { ...state, ...partial }
  emit()
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function cancelPendingRecompute(): void {
  if (pendingRecompute !== null) {
    clearTimeout(pendingRecompute)
    pendingRecompute = null
  }
}

function recomputeNow(): void {
  cancelPendingRecompute()
  const { sourceImage, secondaryImage, activeOperation, params, hoverPixel } = state
  if (!sourceImage) {
    setState({ resultImage: null, processingTimeMs: null, hoverPixel: null })
    return
  }
  const { resultImage, processingTimeMs } = runOperation(
    sourceImage,
    secondaryImage,
    activeOperation,
    params,
  )
  const nextHover = hoverPixel
    ? buildHoverPixel(hoverPixel.x, hoverPixel.y, sourceImage, resultImage)
    : null
  setState({ resultImage, processingTimeMs, hoverPixel: nextHover })
}

function scheduleRecompute(): void {
  cancelPendingRecompute()
  pendingRecompute = setTimeout(() => {
    pendingRecompute = null
    recomputeNow()
  }, PARAM_DEBOUNCE_MS)
}

export function getWorkbenchState(): WorkbenchState {
  return state
}

export function setActiveOperation(operationId: string): void {
  if (!findOperation(operationId) || operationId === state.activeOperation) return
  cancelPendingRecompute()
  state = {
    ...state,
    activeOperation: operationId,
    params: defaultParamsFor(operationId),
  }
  recomputeNow()
}

export function setParam(key: string, value: OperationParamValue): void {
  if (state.params[key] === value) return
  state = { ...state, params: { ...state.params, [key]: value } }
  emit()
  scheduleRecompute()
}

export function replaceParams(nextParams: OperationParams): void {
  state = { ...state, params: { ...nextParams } }
  emit()
  scheduleRecompute()
}

export function loadSourcePreset(id: TestImagePresetId): void {
  const preset = findTestImagePreset(id)
  if (!preset) return
  cancelPendingRecompute()
  state = {
    ...state,
    sourceImage: generateTestImage(id),
    sourcePresetId: id,
    sourceName: preset.label,
    hoverPixel: null,
  }
  recomputeNow()
}

export function setSourceImage(buffer: PixelBuffer, name: string): void {
  cancelPendingRecompute()
  state = {
    ...state,
    sourceImage: buffer,
    sourcePresetId: null,
    sourceName: name,
    hoverPixel: null,
  }
  recomputeNow()
}

export function loadSecondaryPreset(id: TestImagePresetId): void {
  const preset = findTestImagePreset(id)
  if (!preset) return
  cancelPendingRecompute()
  state = {
    ...state,
    secondaryImage: generateTestImage(id),
    secondaryPresetId: id,
    secondaryName: preset.label,
  }
  recomputeNow()
}

export function setSecondaryImage(buffer: PixelBuffer, name: string): void {
  cancelPendingRecompute()
  state = {
    ...state,
    secondaryImage: buffer,
    secondaryPresetId: null,
    secondaryName: name,
  }
  recomputeNow()
}

export function setViewMode(mode: ViewMode): void {
  if (mode === state.viewMode) return
  setState({ viewMode: mode, hoverPixel: null })
}

export function setZoom(zoom: number): void {
  const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM)
  if (!state.zoomFit && state.zoom === next) return
  setState({ zoom: next, zoomFit: false })
}

export function zoomToFit(): void {
  if (state.zoomFit) return
  setState({ zoomFit: true })
}

export function zoomTo100(): void {
  if (!state.zoomFit && state.zoom === 1) return
  setState({ zoom: 1, zoomFit: false })
}

export function setSplitPosition(position: number): void {
  const next = Number(clamp(position, 0, 1).toFixed(4))
  if (next === state.splitPosition) return
  setState({ splitPosition: next })
}

export function setHoverAt(x: number, y: number): void {
  const current = state.hoverPixel
  if (current && current.x === x && current.y === y) return
  const next = buildHoverPixel(x, y, state.sourceImage, state.resultImage)
  if (!next && !current) return
  setState({ hoverPixel: next })
}

export function clearHover(): void {
  if (state.hoverPixel !== null) setState({ hoverPixel: null })
}

export function resetWorkbench(): void {
  cancelPendingRecompute()
  state = createInitialState()
  emit()
}

export function useWorkbenchStore<T>(selector: (current: WorkbenchState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  )
}
