import { expect, test } from 'vitest'
import { type Projet, type ScaleTeam } from '../../src/server/api42/modeles.js'
import { alerteDuJour, composerAgenda } from '../../src/server/domaine/agenda.js'

const H = 3_600_000
const maintenant = new Date('2026-10-22T08:00:00Z')
const apres = (h: number) => new Date(maintenant.getTime() + h * H)

const projet = { id: 7, nom: 'Libft', slug: 'libft' } as Projet
const correction = (id: number, debut: Date, jeCorrige: boolean, extra: Partial<ScaleTeam> = {}): ScaleTeam => ({
  id,
  debut,
  correcteurLogin: jeCorrige ? 'moi' : 'alice',
  corrigesLogins: jeCorrige ? ['bob', 'carol'] : ['moi'],
  projetId: 7,
  nomEquipe: 'eq',
  jeCorrige,
  ...extra,
})
test('deux corrections le meme jour : deux entrees dans l ordre, alerte = la premiere', () => {
  const agenda = composerAgenda(
    [correction(2, new Date('2026-10-22T15:00:00Z'), false), correction(1, new Date('2026-10-22T12:30:00Z'), true)],
    [projet],
    maintenant,
  )
  expect(agenda.map((e) => e.genre)).toEqual(['je_corrige', 'on_me_corrige'])
  expect(agenda[0]).toMatchObject({ titre: 'Tu corriges Libft', sousTitre: 'bob · carol', lienIntra: 'https://profile.intra.42.fr/slots' })
  expect(agenda[1]).toMatchObject({ titre: 'On te corrige Libft', sousTitre: 'moi' })
  expect(alerteDuJour(agenda, null, maintenant)).toBe(agenda[0])
})

test('correction : projet inconnu et correcteur masque', () => {
  const [e] = composerAgenda([correction(1, apres(2), false, { projetId: 99, correcteurLogin: null, corrigesLogins: ['moi'] })], [projet], maintenant)
  expect(e).toMatchObject({ titre: 'On te corrige un projet', sousTitre: 'correcteur encore masqué' })
})

test('rien dans 24 h et blackhole a 46 j : null', () => {
  const agenda = composerAgenda([correction(1, apres(72), true)], [projet], maintenant)
  expect(alerteDuJour(agenda, { joursRestants: 46 }, maintenant)).toBeNull()
})

test('blackhole a 5 j et rien d autre : alerte blackhole', () => {
  expect(alerteDuJour([], { joursRestants: 5 }, maintenant)).toEqual({ genre: 'blackhole', joursRestants: 5, titre: 'Ton horizon est dans 5\u00A0jours' }) // espace insecable : affiche tel quel
  expect(alerteDuJour([], { joursRestants: 1 }, maintenant)).toMatchObject({ titre: 'Ton horizon est demain' })
  expect(alerteDuJour([], { joursRestants: 0 }, maintenant)).toMatchObject({ titre: "Ton horizon est aujourd'hui" })
})

test('priorite : correction > blackhole', () => {
  expect(alerteDuJour([], { joursRestants: 3 }, maintenant)).toMatchObject({ genre: 'blackhole' })
  const agenda = composerAgenda([correction(1, apres(10), true)], [projet], maintenant)
  expect(alerteDuJour(agenda, { joursRestants: 3 }, maintenant)).toMatchObject({ genre: 'je_corrige' })
})

test('fenetre : correction en cours (-1 h) gardee, plus ancienne ou au-dela de 14 j exclue', () => {
  const agenda = composerAgenda(
    [correction(1, apres(-0.5), true), correction(2, apres(-2), true), correction(3, apres(14 * 24 + 1), true), correction(4, apres(13 * 24), true)],
    [projet],
    maintenant,
  )
  expect(agenda.map((e) => e.debut.getTime())).toEqual([apres(-0.5).getTime(), apres(13 * 24).getTime()])
})

test('blackhole passe (joursRestants < 0) : jamais une alerte', () => {
  expect(alerteDuJour([], { joursRestants: -3 }, maintenant)).toBeNull()
})
