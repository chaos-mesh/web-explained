import type { Field } from './settings'

export type Lesson = {
  id: string
  title: string
  description: string
  tryIt: string
  fields: readonly Field[]
}

export type Category = {
  name: string
  kind: string
  doc: string
  lessons: readonly Lesson[]
}

export const pods = ['service', 'mode', 'replicas'] as const
export const timed = ['duration', 'timeout'] as const

export type Group = { title: string; categories: readonly Category[] }
