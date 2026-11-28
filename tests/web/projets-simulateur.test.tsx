import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Me, Projets as Donnees } from '../../src/partage/ecrans'
import { niveauDepuisXp, xpDepuisNiveau } from '../../src/partage/niveau'
import { Projets } from '../../src/web/ecrans/Projets'
import { SessionProvider } from '../../src/web/session'
import fixture from './fixtures/projets.json'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const me: Me = { login: 'lmoheyma', imageUrl: null, level: 7.42, blackhole: null, luIlYA: 0 }
const cleObjectif = 'horizon:objectif:lmoheyma'
const clePlan = 'horizon:plan:lmoheyma'
const base = fixture as Donnees
const projet = (slug: string, nom: string, xp: number, jours: number | null, sujet: string | null = null) => ({
  slug, nom, xp, jours, seul: true, equipeMax: null, sujet,
})
// rncp7-sys : taskmaster compte en Unix/Kernel et en System administration ; Override s'ouvre avec Rainfall.
const donnees: Donnees = {
  ...base,
  rncp: {
    ...base.rncp,
    catalogue: [
      ...base.rncp.catalogue,
      projet('42cursus-taskmaster', 'taskmaster', 9450, 21, 'Job control daemon.'),
      projet('inception-of-things', 'Inception Of Things', 25450, 21),
      projet('42cursus-ft_nmap', 'ft_nmap', 12600, 21),
      projet('42cursus-rainfall', 'Rainfall', 25200, 21),
      projet('42cursus-override', 'Override', 28560, 28),
    ],
    etudiant: { ...base.rncp.etudiant, valides: { ...base.rncp.etudiant.valides, 'inception-of-things': 100 } },
  },
}

function Ou() {
  const l = useLocation()
  return <p data-testid="ou">{l.pathname + l.search + (l.state === null ? '' : ' (etat)')}</p>
}

const monter = (url: string | { pathname: string; state: unknown } = '/projets', d: Donnees = donnees) => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(d))))
  return render(
    <SessionProvider valeur={{ me, recharger: () => {} }}>
      <MemoryRouter initialEntries={[url]}>
        <Projets />
        <Ou />
      </MemoryRouter>
    </SessionProvider>,
  )
}
const ouvrir = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Ouvrir le simulateur' }))
  return screen.getByRole('heading', { level: 1, name: 'Ton plan' })
}
const ligne = (nom: string) => screen.getByRole('checkbox', { name: nom }).closest('li')!
// Onglet d'un groupe (le nom accessible peut porter « bloc rempli » et un compteur).
const onglet = (nom: string) => fireEvent.click(screen.getByRole('tab', { name: new RegExp(nom) }))
const plan = () => JSON.parse(localStorage.getItem(clePlan) ?? 'null')
const level = (xp: number) => niveauDepuisXp(xpDepuisNiveau(7.42) + xp).toFixed(2)

test('cocher taskmaster à 125 : XP 11 813, level recalculé, plan écrit, aucun style', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  const { container } = monter()
  await ouvrir()
  const coche = screen.getByRole('checkbox', { name: 'taskmaster' })
  expect(within(ligne('taskmaster')).queryByRole('radiogroup')).toBeNull()
  fireEvent.click(coche)
  const notes = within(ligne('taskmaster')).getByRole('radiogroup')
  expect(within(notes).getByRole('radio', { name: '100' }).getAttribute('aria-checked')).toBe('true')
  fireEvent.click(within(notes).getByRole('radio', { name: '125' }))
  expect(within(notes).getByRole('radio', { name: '125' }).getAttribute('aria-checked')).toBe('true')
  expect(ligne('taskmaster').textContent).toMatch(/11\s813/)
  expect(ligne('taskmaster').textContent).toContain('21 j')
  expect(ligne('taskmaster').textContent).toContain('compte aussi en System administration')
  expect(plan()).toEqual({ '42cursus-taskmaster': 125 })
  expect(screen.getByText((_, n) => n!.tagName === 'P' && n!.textContent === `7.42 → ${level(11813)}`)).toBeTruthy()
  // Téléphone : barre du résultat, qui renvoie vers le panneau.
  expect(screen.getByRole('link', { name: 'Voir le résultat' }).getAttribute('href')).toBe('#resultat')
  expect(screen.getByRole('complementary').id).toBe('resultat')
  expect(container.querySelector('[style]')).toBeNull()
  // Même plan que l'objectif : l'en-tête reflète ce que le simulateur a changé.
  fireEvent.click(screen.getByRole('button', { name: 'Revenir à l’objectif' }))
  expect(screen.getAllByText(`${level(11813)} / 21`).length).toBeGreaterThan(0)
})

test('projet validé : case cochée et désactivée, note réelle, jamais dans le plan', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter()
  await ouvrir()
  onglet('System administration')
  const coche = screen.getByRole('checkbox', { name: 'Inception Of Things' }) as HTMLInputElement
  expect(coche.checked).toBe(true)
  expect(coche.disabled).toBe(true)
  expect(ligne('Inception Of Things').textContent).toContain('validé à 100')
  fireEvent.click(coche)
  expect(plan()).toBeNull()
})

test('plan relu au remontage ; slug inconnu du catalogue ignoré', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  localStorage.setItem(clePlan, JSON.stringify({ '42cursus-taskmaster': 80, 'inconnu-du-catalogue': 125 }))
  monter()
  await ouvrir()
  expect((screen.getByRole('checkbox', { name: 'taskmaster' }) as HTMLInputElement).checked).toBe(true)
  expect(within(ligne('taskmaster')).getByRole('radio', { name: '80' }).getAttribute('aria-checked')).toBe('true')
  expect(screen.getByText(/^1 projet dans ton plan/)).toBeTruthy()
  expect(screen.queryByText(/inconnu/i)).toBeNull()
  expect(screen.getByText((_, n) => n!.tagName === 'P' && n!.textContent === `7.42 → ${level(7560)}`)).toBeTruthy()
})

test('état { ajouter } (palette) : ajouté à 100 puis l’état disparaît ; slug inconnu ignoré', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter({ pathname: '/projets', state: { ajouter: '42cursus-ft_nmap' } })
  await screen.findByRole('button', { name: 'Ouvrir le simulateur' })
  // Le plan est ecrit par un effet, pas forcement au meme rendu que le bouton.
  await vi.waitFor(() => expect(plan()).toEqual({ '42cursus-ft_nmap': 100 }))
  await vi.waitFor(() => expect(screen.getByTestId('ou').textContent).toBe('/projets'))
  cleanup()
  localStorage.removeItem(clePlan)
  monter({ pathname: '/projets', state: { ajouter: 'pas-un-projet' } })
  await screen.findByRole('button', { name: 'Ouvrir le simulateur' })
  await vi.waitFor(() => expect(screen.getByTestId('ou').textContent).toBe('/projets'))
  expect(plan()).toBeNull()
})

test('?ajouter=<slug> dans l’URL (un lien d’un autre site) : le plan ne change pas', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter('/projets?ajouter=42cursus-ft_nmap')
  await screen.findByRole('button', { name: 'Ouvrir le simulateur' })
  await act(async () => {})
  expect(plan()).toBeNull()
})

test('verrouillé : cochable, « s’ouvre avec Rainfall » jusqu’à ce que Rainfall soit au plan', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter()
  await ouvrir()
  onglet('Security')
  expect(ligne('Override').textContent).toContain('s’ouvre avec Rainfall')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Override' }))
  expect(plan()).toEqual({ '42cursus-override': 100 })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Rainfall' }))
  expect(ligne('Override').textContent).not.toContain('s’ouvre avec')
})

test('résultat : phrase d’écart, blocs recalculés, « Ce plan aide aussi » l’option applicative', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter()
  await ouvrir()
  expect(screen.queryByText('Ce plan aide aussi')).toBeNull()
  fireEvent.click(screen.getByRole('checkbox', { name: 'taskmaster' }))
  onglet('Security')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Rainfall' }))
  const resultat = screen.getByRole('complementary')
  expect(within(resultat).getByText(/^Il te manque .* de level et les 3 blocs\.$/)).toBeTruthy()
  expect(within(resultat).getByText('Unix/Kernel')).toBeTruthy()
  expect(within(resultat).getByText('Ce plan aide aussi')).toBeTruthy()
  expect(within(resultat).getByText(/RNCP 6 · Développement applicatif/)).toBeTruthy()
})

test('« Tout le cursus » : un projet de premier niveau hors des tables est cochable et fait monter le level', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  const d: Donnees = { ...donnees, rncp: { ...donnees.rncp, catalogue: [...donnees.rncp.catalogue, projet('42cursus-ft_vox', 'ft_vox', 15750, 30)] } }
  monter('/projets', d)
  await ouvrir()
  expect(screen.queryByRole('checkbox', { name: 'ft_vox' })).toBeNull()
  onglet('Autres projets')
  fireEvent.click(screen.getByRole('checkbox', { name: 'ft_vox' }))
  expect(plan()).toEqual({ '42cursus-ft_vox': 100 })
  expect(screen.getByText((_, n) => n!.tagName === 'P' && n!.textContent === `7.42 → ${level(15750)}`)).toBeTruthy()
})

test('résultat : les conditions communes de l’option sont rappelées', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter()
  await ouvrir()
  const resultat = screen.getByRole('complementary')
  expect(within(resultat).getAllByText('Projet Suite').length).toBeGreaterThan(0)
  expect(within(resultat).getAllByText('à vérifier sur gcc.42.fr').length).toBeGreaterThan(0)
  expect(within(resultat).getAllByText('Level').length).toBeGreaterThan(0)
})

test('filtre, recherche sans accents ni majuscules, « Tout décocher », retour à l’objectif', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  localStorage.setItem(clePlan, JSON.stringify({ '42cursus-ft_nmap': 100 }))
  monter()
  await ouvrir()
  expect(screen.queryByRole('checkbox', { name: 'ft_hangouts' })).toBeNull()
  onglet('Autres projets')
  expect(screen.getByRole('tab', { name: /Autres projets/ }).getAttribute('aria-selected')).toBe('true')
  expect(screen.getByRole('tabpanel', { name: 'Autres projets' })).toBeTruthy()
  expect(screen.getByRole('checkbox', { name: 'ft_hangouts' })).toBeTruthy()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'JÔB' } })
  expect(screen.getAllByRole('checkbox').map((c) => c.getAttribute('aria-label'))).toEqual(['taskmaster'])
  // La recherche couvre tous les groupes, sans onglets ; vidée, les onglets reviennent.
  expect(screen.queryByRole('tablist')).toBeNull()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } })
  expect(screen.getByRole('status').textContent).toBe('Aucun projet ne correspond à «\u00A0zzz\u00A0».')
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } })
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.getByRole('tablist')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))
  onglet('System administration')
  expect(plan()).toEqual({})
  expect((screen.getByRole('checkbox', { name: 'ft_nmap' }) as HTMLInputElement).checked).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(plan()).toEqual({ '42cursus-ft_nmap': 100 })
  expect((screen.getByRole('checkbox', { name: 'ft_nmap' }) as HTMLInputElement).checked).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Revenir à l’objectif' }))
  expect(screen.getByRole('heading', { level: 1, name: 'RNCP 7 · Systèmes et réseaux' })).toBeTruthy()
})

test('simulateur : navigation clavier sur les onglets et les notes radio', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter()
  await ouvrir()
  const onglets = screen.getAllByRole('tab')
  onglets[0]!.focus()
  fireEvent.keyDown(onglets[0]!, { key: 'ArrowRight' })
  expect(onglets[1]!.getAttribute('aria-selected')).toBe('true')
  fireEvent.keyDown(onglets[1]!, { key: 'Home' })
  expect(onglets[0]!.getAttribute('aria-selected')).toBe('true')
  fireEvent.click(screen.getByRole('checkbox', { name: 'taskmaster' }))
  const radio100 = within(ligne('taskmaster')).getByRole('radio', { name: '100' })
  fireEvent.keyDown(radio100, { key: 'ArrowRight' })
  expect(within(ligne('taskmaster')).getByRole('radio', { name: '125' }).getAttribute('aria-checked')).toBe('true')
})

test('ouvrir puis fermer le simulateur : retour à l’URL d’avant, focus sur le titre de chaque vue', async () => {
  localStorage.setItem(cleObjectif, 'rncp7-sys')
  monter()
  const titre = await ouvrir()
  expect(screen.getByTestId('ou').textContent).toBe('/projets?vue=simulateur')
  expect(document.activeElement).toBe(titre)
  fireEvent.click(screen.getByRole('button', { name: 'Revenir à l’objectif' }))
  const objectif = await screen.findByRole('heading', { level: 1, name: 'RNCP 7 · Systèmes et réseaux' })
  expect(screen.getByTestId('ou').textContent).toBe('/projets')
  expect(document.activeElement).toBe(objectif)
  fireEvent.click(screen.getByRole('button', { name: 'Changer d’objectif' }))
  expect(document.activeElement?.tagName).toBe('H1')
})
