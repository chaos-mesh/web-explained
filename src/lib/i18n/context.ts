import { getContext } from 'svelte'
import { english, type Translate } from './text'

// Each app tree owns its preference. The translator reads the current language on demand.
export const languageKey = Symbol('language')

export function useText(): Translate {
  return getContext<Translate | undefined>(languageKey) ?? english
}
