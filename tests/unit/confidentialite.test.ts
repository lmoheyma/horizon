// La page de confidentialite declare le contenu du cookie de session : un champ ajoute a
// SessionData sans y etre decrit fait echouer ce test (a la compilation, puis a l'execution).
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { SessionData } from '../../src/server/session.js'

const DECLARES = {
  accessToken: 'jeton d’accès',
  refreshToken: 'jeton de renouvellement',
  expiresAt: '2 heures',
  login: 'ton login',
  userId: 'identifiant 42',
  imageUrl: 'photo',
  campusId: 'campus principal',
  sid: 'identifiant de session',
  debut: 'heure de ta connexion',
} satisfies Record<keyof SessionData, string>

test('chaque champ du cookie de session est decrit sur la page de confidentialite', () => {
  const page = readFileSync(new URL('../../src/web/ecrans/Confidentialite.tsx', import.meta.url), 'utf8')
    .replaceAll('&nbsp;', ' ')
    .replace(/\s+/g, ' ')
  for (const [champ, texte] of Object.entries(DECLARES)) expect(page, champ).toContain(texte)
})
