import { resolve } from '$app/paths'

export function routeFor(id?: string, query = '') {
  const path = id ? id + '/' : ''
  return resolve(query ? path + '?' + query : path)
}
