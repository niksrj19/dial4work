import 'server-only';
import { cookies } from 'next/headers';
import { LANG_COOKIE } from '../auth/cookies';
import { DictKey, dictionaries, format, Lang } from './dictionaries';

/** Hindi is the default: most workers prefer it. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === 'en' ? 'en' : 'hi';
}

export async function getT() {
  const lang = await getLang();
  const dict = dictionaries[lang];
  return { lang, t: (key: DictKey, params?: Record<string, string | number>) => format(dict[key], params) };
}
