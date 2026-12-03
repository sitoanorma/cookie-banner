/** Dizionari: italiano predefinito, inglese pronto. Per una nuova lingua basta un file come it.ts e una voce qui. */
import type { Category, Config, Texts } from '../types.ts';
import { it } from './it.ts';
import { en } from './en.ts';

export const DICTIONARIES: Record<string, Texts> = { it, en };

export function pickLang(lang: string | undefined, docLang: string | undefined): string {
  const l = (lang || docLang || 'it').toLowerCase().split('-')[0]!;
  return DICTIONARIES[l] ? l : 'it';
}

export function getTexts(lang: string, overrides: Config['texts'] = {}): Texts {
  const base = DICTIONARIES[lang] ?? it;
  const { categories, purposes, storageTypes, ...rest } = overrides ?? {};
  const cats = { ...base.categories };
  for (const k of Object.keys(categories ?? {}) as Category[]) cats[k] = { ...base.categories[k], ...categories![k] };
  return { ...base, ...rest, categories: cats, purposes: { ...base.purposes, ...purposes }, storageTypes: { ...base.storageTypes, ...storageTypes } } as Texts;
}

/** Sostituisce {nome} con i valori; i segnaposto sconosciuti restano come sono. */
export function format(s: string, vars: Record<string, string>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k]! : m));
}

/** "a, b e c" */
export function joinList(items: string[], and: string): string {
  if (items.length < 2) return items.join('');
  return items.slice(0, -1).join(', ') + ` ${and} ` + items[items.length - 1];
}
