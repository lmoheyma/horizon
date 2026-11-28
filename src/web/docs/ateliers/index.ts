import type { JSX } from 'react'
import { AtelierPipes } from './AtelierPipes'
import { BacPipeline } from './BacPipeline'

export const ATELIERS: Record<'pipes' | 'pipeline', () => JSX.Element> = {
  pipes: AtelierPipes,
  pipeline: BacPipeline,
}
