import { error } from '@sveltejs/kit'
import { lessons } from '#lib/lab/catalog.js'
import type { EntryGenerator, PageLoad } from './$types'

export const entries: EntryGenerator = () => lessons.map(({ id }) => ({ experiment: id }))

export const load: PageLoad = ({ params }) => {
  const lab = lessons.find((item) => item.id === params.experiment)
  if (!lab) error(404, 'Unknown experiment')
  return { lab }
}
