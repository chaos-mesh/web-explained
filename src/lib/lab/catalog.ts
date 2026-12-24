import { experiments } from './experiments'
import { schedules } from './schedules'
import { workflows } from './workflows'
import type { Category, Group, Lesson } from './lesson'

export const sections = [
  { title: 'Experiments', groups: experiments },
  { title: 'Schedules', groups: schedules },
  { title: 'Workflows', groups: workflows },
] as const

type Section = (typeof sections)[number]
export type Experiment = Section['groups'][number]['categories'][number]['lessons'][number]['id']
export type Lab = Lesson & { id: Experiment; category: Category; section: Section['title'] }

function entries(section: Section) {
  const groups: readonly Group[] = section.groups
  return groups.flatMap((group) =>
    group.categories.flatMap((category) =>
      category.lessons.map((lesson) => ({
        ...lesson,
        id: lesson.id as Experiment,
        category,
        section: section.title,
      })),
    ),
  )
}

// The tutorial entry is independent of the order of groups in the experiment picker.
export const introductoryExperiment = 'pod-kill' satisfies Experiment

export function sectionStart(section: Section) {
  if (section.title === 'Experiments') return introductoryExperiment
  return section.groups[0].categories[0].lessons[0].id
}

export const lessons: Lab[] = sections.flatMap(entries)
export const networkDelay = lessons.find((lab) => lab.id === 'network-delay')!
