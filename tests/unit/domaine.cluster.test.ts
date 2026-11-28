import { expect, test } from 'vitest'
import { parserCampusLocation } from '../../src/server/api42/modeles.js'
import { composerCluster, composerPairs, zoneDePoste } from '../../src/server/domaine/cluster.js'

test('parserCampusLocation ecarte le staff et les comptes non-etudiants', () => {
  expect(
    parserCampusLocation({ begin_at: '2026-10-22T09:00:00Z', host: 'f2r1s1', user: { id: 1, login: 'bocal', 'staff?': true, kind: 'admin' } }),
  ).toBeNull()
  expect(
    parserCampusLocation({ begin_at: '2026-10-22T09:00:00Z', host: 'f2r1s1', user: { id: 2, login: 'ext', 'staff?': false, kind: 'external' } }),
  ).toBeNull()
  expect(
    parserCampusLocation({ begin_at: '2026-10-22T09:00:00Z', host: 'f2r1s1', user: { id: 3, login: 'alice', 'staff?': false, kind: 'student' } })?.login,
  ).toBe('alice')
})

test.each([
  ['f2r4s6', 'f2'],
  ['f1r10s12', 'f1'],
  ['c3r2p1', 'c3'],
  ['paul-f4r1s2', 'f4'],
  ['e2r5s1', 'e2'],
  ['bocal', 'autre'],
])('zoneDePoste(%s) -> %s', (hote, attendu) => {
  expect(zoneDePoste(hote)).toBe(attendu)
})

test('composerCluster : deduplique par userId, ecarte les postes hors cluster, trie naturellement par poste et compte par zone', () => {
  const { enLigne, zones } = composerCluster([
    { userId: 1, login: 'alice', imageUrl: null, hote: 'f2r10s1', debut: new Date('2026-10-22T09:00:00Z') },
    { userId: 1, login: 'alice', imageUrl: null, hote: 'f2r2s3', debut: new Date('2026-10-22T10:00:00Z') }, // plus recente
    { userId: 2, login: 'bob', imageUrl: null, hote: 'f1r1s1', debut: new Date('2026-10-22T08:00:00Z') },
    { userId: 3, login: 'claire', imageUrl: null, hote: 'f2r1s4', debut: new Date('2026-10-22T09:30:00Z') },
    { userId: 4, login: 'staff_post', imageUrl: null, hote: 'bocal-imac', debut: new Date('2026-10-22T09:30:00Z') },
  ])
  expect(enLigne.map((p) => [p.login, p.poste, p.zone])).toEqual([
    ['bob', 'f1r1s1', 'f1'],
    ['claire', 'f2r1s4', 'f2'],
    ['alice', 'f2r2s3', 'f2'],
  ])
  expect(zones).toEqual([
    { nom: 'f1', compte: 1 },
    { nom: 'f2', compte: 2 },
  ])
})

test('composerPairs : en_cours d abord, puis valides par note decroissante, exclut soi-meme et echoues', () => {
  const enLigne = [
    { userId: 10, login: 'moi', imageUrl: null, poste: 'f2r1s1', zone: 'f2', debut: '2026-10-22T08:00:00Z' },
    { userId: 11, login: 'camille', imageUrl: null, poste: 'f2r4s6', zone: 'f2', debut: '2026-10-22T08:00:00Z' },
    { userId: 12, login: 'tdupont', imageUrl: null, poste: 'f2r1s11', zone: 'f2', debut: '2026-10-22T09:00:00Z' },
    { userId: 13, login: 'knguyen', imageUrl: null, poste: 'f1r3s9', zone: 'f1', debut: '2026-10-22T09:30:00Z' },
    { userId: 14, login: 'echec', imageUrl: null, poste: 'f4r1s2', zone: 'f4', debut: '2026-10-22T09:30:00Z' },
  ]
  const pairs = composerPairs(
    enLigne,
    [
      { userId: 10, statut: 'in_progress', valide: null, noteFinale: null },
      { userId: 11, statut: 'finished', valide: true, noteFinale: 125 },
      { userId: 12, statut: 'in_progress', valide: null, noteFinale: null },
      { userId: 13, statut: 'finished', valide: true, noteFinale: 100 },
      { userId: 14, statut: 'finished', valide: false, noteFinale: 42 },
    ],
    10,
  )
  expect(pairs.map((p) => [p.login, p.etat, p.note])).toEqual([
    ['tdupont', 'en_cours', null],
    ['camille', 'valide', 125],
    ['knguyen', 'valide', 100],
  ])
})
