import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { sansPrefixeIntra, type DocsPage, type DocsProjet, type EntreeIndex, type LienPage, type ProjetListe } from '../../partage/docs'
import { ErreurHttp, lireDocsPage, lireDocsProjet, lireListeDocs } from '../api'
import { BarreHaute } from '../composants/BarreHaute'
import { BlocDoc } from '../docs/Blocs'
import { type CategorieProjet, IllustrationProjet, metaProjet } from '../docs/IllustrationsProjets'
import { type EtatConcept, lireEtats, marquer, progressionProjet } from '../docs/progression'
import { Quiz } from '../docs/Quiz'
import { SurCettePage } from '../docs/SurCettePage'
import { Texte } from '../docs/Texte'
import { useTitre } from '../titre'
import { useSession } from '../useSession'

type Chargement<T> = T | undefined | 'introuvable' | 'erreur'

// Charge `lire()` ; 401 -> recharger la session, 404 -> 'introuvable', le reste -> 'erreur'.
function useDocs<T>(lire: () => Promise<T>, cles: string[]) {
  const { recharger } = useSession()
  const [d, setD] = useState<Chargement<T>>(undefined)
  const [essai, setEssai] = useState(0)
  useEffect(() => {
    let actif = true
    setD(undefined)
    lire().then(
      (v) => actif && setD(v),
      (e) => {
        if (!actif) return
        if (e instanceof ErreurHttp && e.status === 401) recharger()
        else setD(e instanceof ErreurHttp && e.status === 404 ? 'introuvable' : 'erreur')
      },
    )
    return () => {
      actif = false
    }
  }, [...cles, essai])
  return [d, () => setEssai((n) => n + 1)] as const
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'
const lienRetour = `rounded-[4px] text-ember underline underline-offset-2 hover:text-bone ${focus}`

function ChargementDocs() {
  return (
    <>
      <BarreHaute />
      <main id="contenu-principal" className="mx-auto max-w-[1160px] px-6 py-12 lg:px-12">
        <p role="status" className="text-body text-mist">Lecture des concepts…</p>
      </main>
    </>
  )
}

// `projet` absent du registre : « pas encore de fiches », jamais « Page introuvable ».
function Etat({ d, projet, nom, reessayer }: { d: 'introuvable' | 'erreur' | 'preparation' | undefined; projet?: string; nom?: string; reessayer: () => void }) {
  let corps: ReactNode = null
  if (d === 'preparation')
    corps = (
      <>
        <h1 className="titre-point font-titre text-[34px] leading-[38px] font-extrabold tracking-[-0.04em] text-balance lowercase text-bone">{nom ?? projet}</h1>
        <p className="text-body text-mist">Pas encore de fiches pour ce projet.</p>
        <Link to="/comprendre" className={lienRetour}>Voir les projets disponibles</Link>
      </>
    )
  else if (d === 'introuvable')
    corps = (
      <>
        <h1 className="font-titre text-[28px] leading-[32px] font-extrabold tracking-[-0.04em] text-balance lowercase text-bone">
          Page introuvable.
        </h1>
        {projet ? (
          <Link to={`/comprendre/${projet}`} className={lienRetour}>Retour aux concepts de {projet}</Link>
        ) : (
          <Link to="/comprendre" className={lienRetour}>Retour à Comprendre</Link>
        )}
      </>
    )
  else if (d === 'erreur')
    corps = (
      <>
        <h1 className="font-titre text-[28px] leading-[32px] font-extrabold tracking-[-0.04em] text-balance lowercase text-bone">
          Impossible de charger les concepts.
        </h1>
        <button type="button" onClick={reessayer} className={`h-9 w-fit cursor-pointer rounded-[6px] border border-white/10 bg-night px-3.5 text-label text-bone hover:border-white/20 ${focus}`}>
          Réessayer
        </button>
      </>
    )
  return (
    <>
      <BarreHaute />
      <main id="contenu-principal" className="mx-auto flex max-w-[1160px] flex-col items-start gap-3 px-6 py-12 lg:px-12">{corps}</main>
    </>
  )
}

function Pastille({ etat, courant = false }: { etat: EtatConcept; courant?: boolean }) {
  if (etat === 'compris') {
    return <span className="size-1.5 shrink-0 rounded-full bg-bone" role="img" aria-label="compris" />
  }
  if (courant || etat === 'lu') {
    return <span className="size-1.5 shrink-0 rounded-full bg-ember" role="img" aria-label="lu" />
  }
  return <span className="size-1.5 shrink-0 rounded-full bg-white/[0.14]" role="img" aria-label="pas encore lu" />
}

function NavComprendre({ projet, slug, etats }: { projet: DocsProjet; slug?: string; etats: Record<string, EtatConcept> }) {
  const etat = (c: EntreeIndex): EtatConcept => etats[`${projet.projet}/${c.slug}`] ?? 'rien'
  const { compris, total } = progressionProjet(projet, etats)
  return (
    <nav aria-label={`Concepts de ${projet.titre}`} className="text-[13px]">
      <div className="flex items-baseline justify-between gap-2 px-2.5 pb-1">
        <Link to={`/comprendre/${projet.projet}`} className={`titre-point min-w-0 truncate rounded-[4px] font-titre text-[18px] font-extrabold tracking-[-0.035em] lowercase text-bone transition-colors hover:text-ember ${focus}`}>
          {projet.titre}
        </Link>
        <span className="shrink-0 font-mono text-[11px] text-mist tabular-nums">{compris} sur {total} compris</span>
      </div>
      <svg viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true" className="mx-2.5 mt-2.5 mb-5 h-[2px] w-[calc(100%-1.25rem)]">
        <rect width="100" height="2" className="fill-white/[0.08]" />
        <rect width={total ? (compris / total) * 100 : 0} height="2" className="fill-ember" />
      </svg>
      <ul className="flex flex-col gap-0.5">
        {projet.concepts.map((c) => {
          const actif = c.slug === slug
          return (
            <li key={c.slug}>
              {c.disponible ? (
                <Link
                  to={`/comprendre/${projet.projet}/${c.slug}`}
                  aria-current={actif ? 'page' : undefined}
                  className={`flex items-center gap-2.5 rounded-[6px] px-2.5 py-2 transition-colors ${focus} ${actif ? 'bg-raised font-medium text-bone' : 'text-[#8A8E99] hover:bg-night hover:text-bone'}`}
                >
                  <Pastille etat={etat(c)} courant={actif} />
                  <span className="min-w-0 leading-snug text-pretty">{c.titre}</span>
                </Link>
              ) : (
                <span className="flex items-center gap-2.5 px-2.5 py-2 text-mist">
                  <Pastille etat="rien" />
                  <span className="min-w-0 leading-snug text-pretty">{c.titre}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px]">bientôt</span>
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {projet.outils.length > 0 && (
        <div className="mt-6 border-t border-white/[0.06] pt-4">
          <ul className="flex flex-col gap-0.5">
            {projet.outils.map((o) => (
              <li key={o.url}>
                <a href={o.url} target="_blank" rel="noopener noreferrer" className={`flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-[12px] text-mist transition-colors hover:text-bone ${focus}`}>
                  <span className="min-w-0 leading-snug text-pretty">{o.titre}</span>
                  <span className="shrink-0" aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  )
}

function Cadre({ projet, slug, etats, droite, children }: { projet: DocsProjet; slug?: string; etats: Record<string, EtatConcept>; droite?: ReactNode; children: ReactNode }) {
  return (
    <>
      <BarreHaute />
      <div className="mx-auto grid max-w-[1440px] pb-20 md:grid-cols-[272px_minmax(0,1fr)] md:pb-0 xl:grid-cols-[272px_minmax(0,1fr)_232px]">
        <details className="border-b border-white/[0.06] px-6 py-3 md:hidden">
          <summary className={`cursor-pointer rounded-[4px] text-body text-bone hover:text-ember ${focus}`}>Concepts de {projet.titre}</summary>
          <div className="pt-3"><NavComprendre projet={projet} slug={slug} etats={etats} /></div>
        </details>
        <div className="sticky top-0 hidden max-h-screen self-start overflow-auto overscroll-contain border-r border-white/[0.06] py-9 pr-4 pl-6 md:block">
          <NavComprendre projet={projet} slug={slug} etats={etats} />
        </div>
        <main id="contenu-principal" className="min-w-0 px-6 py-10 md:px-14 lg:px-[72px]">{children}</main>
        {droite}
      </div>
    </>
  )
}

// Titre d'un projet sans pages : le nom lisible passe par le state du lien, sinon le slug sans prefixe.
function Nom(props: { d: 'preparation'; projet: string; reessayer: () => void }) {
  const nom = (useLocation().state as { nom?: string } | null)?.nom
  return <Etat {...props} nom={nom ?? sansPrefixeIntra(props.projet)} />
}

// 404 sur le projet = projet absent du registre (null), pas une page introuvable.
const projetOuNull = (projet: string) =>
  lireDocsProjet(projet).catch((e) => {
    if (e instanceof ErreurHttp && e.status === 404) return null
    throw e
  })

const CATEGORIES: ('Tous' | CategorieProjet)[] = ['Tous', 'Système', 'Algorithmes', 'Réseau', 'C++ & Graphique']

export function ComprendreIndexEcran() {
  const { me } = useSession()
  const [d, reessayer] = useDocs(lireListeDocs, [])
  const [filtre, setFiltre] = useState<'Tous' | CategorieProjet>('Tous')
  if (d === undefined) return <ChargementDocs />
  if (d === 'introuvable' || d === 'erreur') return <Etat d="erreur" reessayer={reessayer} />
  const etats = lireEtats(me.login)
  const totaux = d.reduce(
    (acc, p) => {
      const pr = progressionProjet(p, etats)
      return { compris: acc.compris + pr.compris, total: acc.total + pr.total }
    },
    { compris: 0, total: 0 },
  )
  const visibles = filtre === 'Tous' ? d : d.filter((p) => metaProjet(p.projet)?.categorie === filtre)
  const enCoursReprise = d.find((p) => {
    const pr = progressionProjet(p, etats)
    return pr.compris > 0 && pr.compris < pr.total && pr.reprendre
  })
  const reprise = enCoursReprise ? progressionProjet(enCoursReprise, etats).reprendre : null
  return (
    <>
      <BarreHaute />
      <main id="contenu-principal" className="mx-auto flex max-w-[1160px] flex-col gap-7 px-6 py-10 pb-24 md:pb-12 lg:px-12 lg:py-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex flex-col gap-2.5">
            <h1 className="titre-point font-titre text-[40px] leading-[42px] font-extrabold tracking-[-0.045em] text-balance lowercase text-bone sm:text-[46px] sm:leading-[46px]">
              Comprendre
            </h1>
            <p className="max-w-[60ch] text-[15px] text-mist">Choisis un projet pour travailler ses concepts, sans aucun corrigé.</p>
          </div>
          {totaux.total > 0 && (
            <div className="flex w-full max-w-60 flex-col gap-2 pb-1">
              <div className="flex justify-between text-[12px]">
                <span className="text-mist">Progression</span>
                <span className="font-mono text-bone tabular-nums">
                  {totaux.compris} / {totaux.total}
                </span>
              </div>
              <svg viewBox="0 0 100 2.5" preserveAspectRatio="none" aria-hidden="true" className="h-[2.5px] w-full">
                <rect width="100" height="2.5" rx="1.25" className="fill-white/[0.08]" />
                <rect width={(totaux.compris / totaux.total) * 100} height="2.5" rx="1.25" className="fill-ember" />
              </svg>
            </div>
          )}
        </div>

        {d.length === 0 ? (
          <p className="text-body text-mist">Aucun projet n’a encore de pages.</p>
        ) : (
          <>
            {d.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-3.5">
                <div className="flex flex-wrap items-center gap-5 text-[13px]">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={filtre === cat}
                      onClick={() => setFiltre(cat)}
                      className={`cursor-pointer rounded-[4px] transition-colors ${focus} ${filtre === cat ? 'font-semibold text-bone' : 'text-mist hover:text-bone'}`}
                    >
                      {cat}
                      {cat === 'Tous' && <span className="ml-1.5 font-mono text-[11px] font-normal text-mist tabular-nums">{d.length}</span>}
                    </button>
                  ))}
                </div>
                {enCoursReprise && reprise && (
                  <Link
                    to={`/comprendre/${enCoursReprise.projet}/${reprise.slug}`}
                    className={`rounded-[4px] text-[13px] text-mist transition-colors hover:text-bone ${focus}`}
                  >
                    Reprendre&nbsp;: <span className="font-medium text-bone">{enCoursReprise.titre}</span>{' '}
                    <span aria-hidden="true" className="text-ember">→</span>
                  </Link>
                )}
              </div>
            )}

            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibles.map((p: ProjetListe) => {
                const { compris, total } = progressionProjet(p, etats)
                const meta = metaProjet(p.projet)
                const termine = total > 0 && compris === total
                const entame = compris > 0 && !termine
                return (
                  <li key={p.projet}>
                    <Link
                      to={`/comprendre/${p.projet}`}
                      className={`group relative flex h-full min-h-[184px] flex-col justify-between gap-5 overflow-hidden rounded-[8px] border p-6 transition-colors ${focus} ${
                        entame
                          ? 'surface-v8-active border-white/[0.14] bg-raised hover:border-white/[0.24]'
                          : 'surface-v8 border-white/[0.06] bg-night hover:border-white/[0.14]'
                      }`}
                    >
                      {/* Bornée à 42 % de la carte, le texte prend le reste : l'illustration ne passe plus sous le résumé. */}
                      <IllustrationProjet projet={p.projet} classe="max-w-[42%] !h-auto" />

                      <div className="relative z-1 flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="flex items-center gap-1.5 text-mist">
                          {entame && <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />}
                          {meta ? meta.cercle : '42'}
                        </span>
                        <span className={`tabular-nums ${termine ? 'text-bone' : 'text-mist'}`}>
                          {/* 0 ou 1 : singulier, a la francaise. */}
                          {compris} concept{compris > 1 ? 's' : ''} sur {total} compris
                        </span>
                      </div>

                      <div className="relative z-1 flex max-w-[56%] flex-col gap-1.5">
                        <span className="font-titre text-[20px] leading-6 font-bold tracking-[-0.03em] text-bone transition-colors group-hover:text-white">
                          {p.titre}
                        </span>
                        {meta && <span className="text-[13px] leading-[19px] text-mist">{meta.resume}</span>}
                      </div>

                      <svg viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true" className="relative z-1 h-[2px] w-full">
                        <rect width="100" height="2" className="fill-white/[0.07]" />
                        <rect width={total ? (compris / total) * 100 : 0} height="2" className={termine ? 'fill-bone' : 'fill-ember'} />
                      </svg>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </main>
    </>
  )
}

export function ComprendreProjetEcran() {
  const { me } = useSession()
  const { projet = '' } = useParams()
  const [d, reessayer] = useDocs(() => projetOuNull(projet), [projet])
  useTitre(typeof d === 'object' && d !== null ? d.titre : '')
  if (d === undefined) return <ChargementDocs />
  if (d === null) return <Nom d="preparation" projet={projet} reessayer={reessayer} />
  if (d === 'introuvable' || d === 'erreur') return <Etat d="erreur" reessayer={reessayer} />
  const etats = lireEtats(me.login)
  const { compris, total, reprendre } = progressionProjet(d, etats)
  // Rien de compris : on part de la premiere page (la vue d'ensemble) ; sinon la reprise.
  const premiere = d.concepts.find((c) => c.disponible)
  const suite = (compris > 0 && reprendre) || premiere
  return (
    <Cadre projet={d} etats={etats}>
      <h1 className="titre-point font-titre text-[38px] leading-[42px] font-extrabold tracking-[-0.045em] text-balance lowercase text-bone">
        {d.titre}
      </h1>
      {/* La vue d'ensemble est listee dans le menu mais ne compte pas : on le dit, sinon 9 lignes pour « 8 concepts ». */}
      <p className="mt-3 text-[15px] text-mist tabular-nums">
        Une vue d'ensemble, puis {total} concepts. {compris} compris.
      </p>
      {suite && (
        <Link
          to={`/comprendre/${d.projet}/${suite.slug}`}
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-[8px] bg-bone px-5 font-titre text-[14px] font-bold text-ink transition-colors hover:bg-bone/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          {compris === 0 ? 'Commencer' : 'Reprendre'}&nbsp;: {suite.titre} →
        </Link>
      )}
    </Cadre>
  )
}

const onglets = ['comprendre', 'essaie', 'verifie'] as const
type OngletPage = (typeof onglets)[number]
const nomOnglet = { comprendre: 'Comprendre', essaie: 'Essaie', verifie: 'Vérifie' }

export function ComprendrePageEcran() {
  const { projet = '', slug = '' } = useParams()
  const [d, reessayer] = useDocs(async () => {
    // En parallele ; meme semantique qu'en sequence : l'erreur du projet prime, puis projet absent, puis celle de la page.
    const [p, pg] = await Promise.allSettled([projetOuNull(projet), lireDocsPage(projet, slug)])
    if (p.status === 'rejected') throw p.reason
    if (p.value === null) return null
    if (pg.status === 'rejected') throw pg.reason
    return [p.value, pg.value] as const
  }, [projet, slug])
  if (d === undefined) return <ChargementDocs />
  if (d === null) return <Nom d="preparation" projet={projet} reessayer={reessayer} />
  if (d === 'introuvable' || d === 'erreur') return <Etat d={d} projet={projet} reessayer={reessayer} />
  return <Page key={`${projet}/${slug}`} projet={d[0]} page={d[1]} />
}

function Page({ projet, page }: { projet: DocsProjet; page: DocsPage }) {
  const { me } = useSession()
  useTitre(`${page.titre} · ${projet.titre}`)
  const [params, setParams] = useSearchParams()
  const cle = `${page.projet}/${page.slug}`
  const [etats, setEtats] = useState(() => lireEtats(me.login))
  useEffect(() => {
    marquer(me.login, cle, 'lu')
    setEtats(lireEtats(me.login))
  }, [me.login, cle])
  const brut = params.get('onglet')
  const onglet: OngletPage = (onglets as readonly string[]).includes(brut ?? '') ? (brut as OngletPage) : 'comprendre'
  const choisirOnglet = (o: OngletPage) => {
    setParams(
      (p) => {
        const suivant = new URLSearchParams(p)
        if (o === 'comprendre') suivant.delete('onglet')
        else suivant.set('onglet', o)
        return suivant
      },
      { replace: true },
    )
  }
  const refsOnglets = useRef<(HTMLButtonElement | null)[]>([])
  const toucheOnglet = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let cible: number | null = null
    if (e.key === 'ArrowRight') cible = (i + 1) % onglets.length
    else if (e.key === 'ArrowLeft') cible = (i - 1 + onglets.length) % onglets.length
    else if (e.key === 'Home') cible = 0
    else if (e.key === 'End') cible = onglets.length - 1
    if (cible === null) return
    e.preventDefault()
    choisirOnglet(onglets[cible]!)
    refsOnglets.current[cible]?.focus()
  }
  const sections = page.comprendre.flatMap((b) => (b.type === 'titre' ? [{ id: b.id, texte: b.texte }] : []))
  const total = page.verifie.length
  const [score, setScore] = useState(0)
  // « Revoir la section » : l'ancre vit dans l'onglet Comprendre, masque tant qu'il n'est pas affiche.
  // On attend donc le rendu de cet onglet pour defiler, puis on y place le focus (clavier, lecteur d'ecran).
  const [aRevoir, setARevoir] = useState<string | null>(null)
  useEffect(() => {
    if (aRevoir === null || onglet !== 'comprendre') return
    const cible = document.getElementById(aRevoir)
    setARevoir(null)
    if (!cible) return
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    cible.scrollIntoView?.({ behavior: reduit ? 'auto' : 'smooth' })
    if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1')
    cible.focus({ preventScroll: true })
  }, [aRevoir, onglet])
  const prerequis = page.prerequis
  return (
    <Cadre projet={projet} slug={page.slug} etats={etats} droite={onglet === 'comprendre' ? <SurCettePage sections={sections} /> : <div className="hidden xl:block" />}>
      <article className="max-w-[740px]">
        <p className="text-[12px] text-mist">
          <Link to="/comprendre" className={`rounded-[4px] hover:text-bone ${focus}`}>Comprendre</Link> /{' '}
          <Link to={`/comprendre/${page.projet}`} className={`rounded-[4px] hover:text-bone ${focus}`}>{projet.titre}</Link> /{' '}
          <span className="text-mist">{page.titre}</span>
        </p>
        <h1 className="titre-point mt-3.5 mb-3.5 font-titre text-[34px] leading-[38px] font-extrabold tracking-[-0.045em] text-balance lowercase text-bone sm:text-[40px] sm:leading-[44px]">
          {page.titre}
        </h1>
        <p className="mb-4 text-[16px] leading-[25px] text-[#8A8E99]"><Texte texte={page.intro} /></p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#6B6F7C]">
          <span className="font-mono">{page.duree}</span>
          {prerequis && (
            <span>
              Prérequis&nbsp;:{' '}
              <Link to={`/comprendre/${page.projet}/${prerequis.slug}`} className={`rounded-[4px] text-bone hover:text-ember ${focus}`}>
                {prerequis.titre}
              </Link>
            </span>
          )}
          {page.mans.map((m) => (
            <code key={m} translate="no" className="font-mono text-[#8A8E99]">{m}</code>
          ))}
        </p>

        <div role="tablist" aria-label="Sections de la page" className="mt-8 mb-4 flex gap-7 border-b border-white/[0.07]">
          {onglets.map((o, i) => (
            <button
              key={o}
              ref={(el) => { refsOnglets.current[i] = el }}
              type="button"
              role="tab"
              id={`onglet-${o}`}
              tabIndex={onglet === o ? 0 : -1}
              aria-selected={onglet === o}
              aria-controls="panneau-docs"
              onClick={() => choisirOnglet(o)}
              onKeyDown={(e) => toucheOnglet(e, i)}
              className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 pb-3 text-[13px] transition-colors ${focus} ${
                onglet === o ? 'border-bone font-semibold text-bone' : 'border-transparent text-mist hover:text-bone'
              }`}
            >
              {nomOnglet[o]}
              {o === 'verifie' && <span className="font-mono text-[11px] text-ember tabular-nums">{score}/{total}</span>}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="panneau-docs" aria-labelledby={`onglet-${onglet}`}>
          <div hidden={onglet !== 'verifie'}>
            <Quiz
              questions={page.verifie}
              actif={onglet === 'verifie'}
              surScore={setScore}
              surFin={(bonnes) => {
                if (bonnes !== total) return
                marquer(me.login, cle, 'compris')
                setEtats(lireEtats(me.login))
              }}
              revoir={(id) => {
                setARevoir(id)
                choisirOnglet('comprendre')
              }}
            />
          </div>
          <div hidden={onglet !== 'comprendre'}>{page.comprendre.map((b, i) => <BlocDoc key={i} bloc={b} />)}</div>
          <div hidden={onglet !== 'essaie'}>{page.essaie.map((b, i) => <BlocDoc key={i} bloc={b} />)}</div>
        </div>

        <aside className="my-8 border-l-2 border-ember py-1 pl-4">
          <p className="mb-1 text-body font-semibold text-bone">Défi&nbsp;: modification en correction</p>
          <p className="text-body text-[#8A8E99]"><Texte texte={page.defi} /></p>
        </aside>

        <div className="mt-10 grid gap-4 border-t border-white/[0.06] pt-6 sm:grid-cols-2">
          <CartePage sens="Précédent" lien={page.precedent} projet={projet} />
          <CartePage sens="Suivant" lien={page.suivant} projet={projet} />
        </div>
      </article>
    </Cadre>
  )
}

function CartePage({ sens, lien, projet }: { sens: string; lien: LienPage | null; projet: DocsProjet }) {
  if (!lien) return <div />
  const dispo = projet.concepts.some((c) => c.slug === lien.slug && c.disponible)
  const droite = sens === 'Suivant'
  const corps = (
    <span className={`flex flex-col gap-0.5 ${droite ? 'sm:items-end sm:text-right' : ''}`}>
      <span className="text-[11px] text-mist">{sens}</span>
      <span className="text-[13px] font-medium text-bone">
        {droite ? `${lien.titre} →` : `← ${lien.titre}`}
      </span>
    </span>
  )
  const cadre = 'block rounded-[6px] p-2 transition-colors'
  return dispo ? <Link to={`/comprendre/${projet.projet}/${lien.slug}`} className={`${cadre} hover:bg-night ${focus}`}>{corps}</Link> : <div className={`${cadre} opacity-50`}>{corps}</div>
}
