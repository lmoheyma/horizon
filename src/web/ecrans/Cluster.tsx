import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Cluster as Donnees, PairCluster, PairsProjet } from '../../partage/ecrans'
import { ErreurHttp, lireCluster, lirePairsCluster } from '../api'
import { Avatar } from '../composants/Avatar'
import { BandeauDegrade, useRelecture } from '../composants/BandeauDegrade'
import { BarreHaute } from '../composants/BarreHaute'
import { normaliser } from '../composants/Palette'
import { useSession } from '../useSession'
import { Incident } from './Incident'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'
type FiltrePair = 'tous' | 'en_cours' | 'valide'

function dureeEnLigne(debutIso: string): string {
  const min = Math.max(1, Math.round((Date.now() - Date.parse(debutIso)) / 60_000))
  if (min < 60) return `${min}\u00A0min`
  const h = Math.floor(min / 60)
  const r = min % 60
  return r === 0 ? `${h}\u00A0h` : `${h}\u00A0h\u00A0${String(r).padStart(2, '0')}`
}

export function Cluster() {
  const { recharger } = useSession()
  const [d, setD] = useState<Donnees | undefined | 'incident'>(undefined)
  const [actualisation, setActualisation] = useState(false)

  const charger = (discret = false) => {
    if (!discret) setD(undefined)
    else setActualisation(true)
    lireCluster()
      .then(setD, (e) => {
        if (e instanceof ErreurHttp && e.status === 401) recharger()
        else if (!discret) setD('incident')
      })
      .finally(() => setActualisation(false))
  }
  useEffect(() => charger(false), [])
  useRelecture(d !== undefined && d !== 'incident' && d.perime !== null, () =>
    lireCluster().then(setD, (e) => e instanceof ErreurHttp && e.status === 401 && recharger()),
  )
  if (d === 'incident') return <Incident reessayer={() => charger(false)} />
  return (
    <>
      <BarreHaute />
      {d ? <Corps d={d} actualisation={actualisation} actualiser={() => charger(true)} /> : <Squelette />}
    </>
  )
}

function Corps({ d, actualisation, actualiser }: { d: Donnees; actualisation: boolean; actualiser: () => void }) {
  const { recharger } = useSession()
  const [projetId, setProjetId] = useState<number | null>(() => d.projetsEnCours[0]?.projetId ?? null)
  const [filtrePair, setFiltrePair] = useState<FiltrePair>('tous')
  const [pairsEtat, setPairsEtat] = useState<PairsProjet | 'chargement' | 'erreur' | null>(null)
  const [zone, setZone] = useState<string>('tous')
  const [recherche, setRecherche] = useState('')
  const refsZones = useRef<(HTMLButtonElement | null)[]>([])

  // Garde un projetId valide si la liste change apres actualisation.
  const projetActif = d.projetsEnCours.find((p) => p.projetId === projetId) ?? d.projetsEnCours[0] ?? null

  useEffect(() => {
    if (!projetActif) {
      setPairsEtat(null)
      return
    }
    let actif = true
    setPairsEtat('chargement')
    lirePairsCluster(projetActif.projetId).then(
      (res) => {
        if (actif) setPairsEtat(res)
      },
      (e) => {
        if (!actif) return
        if (e instanceof ErreurHttp && e.status === 401) recharger()
        else setPairsEtat('erreur')
      },
    )
    return () => {
      actif = false
    }
  }, [projetActif?.projetId, d])

  const pairs = pairsEtat && typeof pairsEtat === 'object' ? pairsEtat.pairs : []
  const pairParUser = useMemo(() => new Map<number, PairCluster>(pairs.map((p) => [p.userId, p])), [pairs])
  const nbEnCours = pairs.filter((p) => p.etat === 'en_cours').length
  const nbValides = pairs.filter((p) => p.etat === 'valide').length
  const pairsVisibles = filtrePair === 'tous' ? pairs : pairs.filter((p) => p.etat === filtrePair)

  const ongletsZones = useMemo(
    () => [{ nom: 'tous', libelle: 'Tous', compte: d.enLigne.length }, ...d.zones.map((z) => ({ nom: z.nom, libelle: z.nom, compte: z.compte }))],
    [d.enLigne.length, d.zones],
  )
  const zoneActive = ongletsZones.some((z) => z.nom === zone) ? zone : 'tous'
  const q = normaliser(recherche.trim())

  const visibles = useMemo(() => {
    return d.enLigne.filter((p) => {
      if (q === '' && zoneActive !== 'tous' && p.zone !== zoneActive) return false
      if (q !== '' && !normaliser(`${p.login} ${p.poste}`).includes(q)) return false
      return true
    })
  }, [d.enLigne, zoneActive, q])

  const toucheZone = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let cible: number | null = null
    if (e.key === 'ArrowRight') cible = (idx + 1) % ongletsZones.length
    else if (e.key === 'ArrowLeft') cible = (idx - 1 + ongletsZones.length) % ongletsZones.length
    else if (e.key === 'Home') cible = 0
    else if (e.key === 'End') cible = ongletsZones.length - 1
    if (cible === null) return
    e.preventDefault()
    setZone(ongletsZones[cible]!.nom)
    refsZones.current[cible]?.focus()
  }

  return (
    <div className="pb-24 md:pb-12">
      {d.perime && <BandeauDegrade age={d.perime.age} />}
      <main id="contenu-principal" className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-8 md:px-10 md:py-10">
        {/* En-tete */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex flex-col gap-1.5">
            <h1 className="titre-point font-titre text-[36px] leading-[38px] font-extrabold tracking-[-0.045em] text-bone lowercase sm:text-[42px] sm:leading-[44px]">
              Cluster
            </h1>
            <p className="text-[14px] text-mist">Qui est sur place maintenant et qui travaille ou a déjà validé ton projet.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3.5">
            <p className="flex items-center gap-2 font-mono text-[12.5px] text-bone tabular-nums">
              <span aria-hidden="true" className={`size-1.5 rounded-full ${d.enLigne.length > 0 ? 'bg-ember' : 'bg-mist'}`} />
              <span>
                {d.enLigne.length} en ligne
              </span>
            </p>
            <button
              type="button"
              onClick={actualiser}
              disabled={actualisation}
              className={`h-8 cursor-pointer rounded-[6px] border border-white/[0.09] bg-raised px-3 text-[12.5px] text-bone transition-colors hover:border-white/[0.18] disabled:cursor-default disabled:opacity-50 ${focus}`}
            >
              {actualisation ? 'Actualisation…' : 'Actualiser'}
            </button>
          </div>
        </div>

        {/* Bloc Peer-to-peer sur ton projet */}
        {projetActif && (
          <section className="surface-v8 flex flex-col gap-4 rounded-[10px] border border-white/[0.07] bg-night p-5 md:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-1">
                <h2 className="text-[11px] font-medium tracking-[0.12em] text-ember uppercase">Peer-to-peer sur ton projet</h2>
                <p className="text-[13.5px] text-mist">
                  {pairsEtat === 'chargement'
                    ? `Recherche des étudiants sur ${projetActif.nom}…`
                    : pairsEtat === 'erreur'
                      ? `Impossible de lire les pairs sur ${projetActif.nom}.`
                      : pairs.length === 0
                        ? `Personne au cluster sur ${projetActif.nom} en ce moment.`
                        : `${nbEnCours} en cours et ${nbValides} déjà validé${nbValides > 1 ? 's' : ''} au cluster en ce moment.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {pairs.length > 0 && (
                  <div role="group" aria-label="Filtrer par statut" className="flex items-center gap-0.5 rounded-[6px] border border-white/[0.07] bg-ink p-0.5">
                    {(
                      [
                        ['tous', `Tous · ${pairs.length}`],
                        ['en_cours', `En cours · ${nbEnCours}`],
                        ['valide', `Validé · ${nbValides}`],
                      ] as const
                    ).map(([id, libelle]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={filtrePair === id}
                        onClick={() => setFiltrePair(id)}
                        className={`cursor-pointer rounded-[4px] px-2.5 py-1 text-[12px] transition-colors ${focus} ${
                          filtrePair === id ? 'bg-raised font-medium text-bone' : 'text-mist hover:text-bone'
                        }`}
                      >
                        {libelle}
                      </button>
                    ))}
                  </div>
                )}
                <div role="group" aria-label="Projets en cours" className="flex items-center gap-0.5 rounded-[6px] border border-white/[0.07] bg-ink p-0.5">
                  {d.projetsEnCours.map((p) => {
                    const actif = p.projetId === projetActif.projetId
                    return (
                      <button
                        key={p.projetId}
                        type="button"
                        aria-pressed={actif}
                        onClick={() => {
                          setProjetId(p.projetId)
                          setFiltrePair('tous')
                        }}
                        className={`cursor-pointer rounded-[4px] px-3 py-1 text-[12.5px] transition-colors ${focus} ${
                          actif ? 'bg-bone font-medium text-ink' : 'text-mist hover:text-bone'
                        }`}
                      >
                        {p.nom}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {pairsEtat === 'chargement' ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-22 rounded-[8px] border border-white/[0.06] bg-raised motion-safe:animate-pulse" />
                ))}
              </div>
            ) : pairsVisibles.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {pairsVisibles.slice(0, 12).map((p) => (
                  <li key={p.userId}>
                    <a
                      href={`https://profile.intra.42.fr/users/${encodeURIComponent(p.login)}`}
                      target="_blank"
                      rel="noopener"
                      className={`flex flex-col gap-3 rounded-[8px] border p-3.5 transition-colors hover:border-white/[0.18] ${focus} ${
                        p.etat === 'en_cours' ? 'border-white/[0.11] bg-raised' : 'border-white/[0.07] bg-raised/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar url={p.imageUrl} login={p.login} />
                          <span className="truncate text-[13.5px] font-medium text-bone">{p.login}</span>
                        </div>
                        <span
                          className={`shrink-0 rounded-[4px] border border-white/[0.08] bg-ink px-1.5 py-0.5 font-mono text-[11.5px] ${
                            p.etat === 'en_cours' ? 'text-ember' : 'text-bone'
                          }`}
                        >
                          {p.poste}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] tabular-nums">
                        {p.etat === 'en_cours' ? (
                          <span className="flex items-center gap-1.5 text-ember">
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
                            en cours
                          </span>
                        ) : (
                          <span className="text-bone">validé{p.note !== null ? ` à ${p.note}` : ''}</span>
                        )}
                        <span className="text-mist">{dureeEnLigne(p.debut)} · ↗</span>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            ) : pairs.length > 0 ? (
              <p className="text-[13px] text-mist">Aucun étudiant dans ce filtre pour {projetActif.nom}.</p>
            ) : null}
          </section>
        )}

        {/* Barre filtres zones + recherche */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.06] pb-3 md:flex-row md:items-center md:pb-0">
            <div role="tablist" aria-label="Zones du cluster" className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
              {ongletsZones.map((z, idx) => {
                const actif = q === '' && zoneActive === z.nom
                return (
                  <button
                    key={z.nom}
                    ref={(el) => {
                      refsZones.current[idx] = el
                    }}
                    type="button"
                    role="tab"
                    tabIndex={actif || (q !== '' && idx === 0) ? 0 : -1}
                    aria-selected={actif}
                    onClick={() => {
                      setZone(z.nom)
                      if (q !== '') setRecherche('')
                    }}
                    onKeyDown={(e) => toucheZone(e, idx)}
                    className={`-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-[13px] transition-colors ${focus} ${
                      actif ? 'border-ember font-medium text-bone' : 'border-transparent text-mist hover:text-bone'
                    }`}
                  >
                    <span>{z.libelle}</span>
                    <span className={`font-mono text-[11px] tabular-nums ${actif ? 'text-ember' : 'text-[#5C606D]'}`}>{z.compte}</span>
                  </button>
                )
              })}
            </div>
            <input
              type="search"
              name="recherche-cluster"
              autoComplete="off"
              spellCheck={false}
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              aria-label="Chercher un login ou un poste"
              placeholder="Chercher un login ou un poste (f2r4)…"
              className="h-9 w-full rounded-[6px] border border-white/[0.08] bg-night px-3 text-[13px] text-bone outline-none transition-colors placeholder:text-[#5C606D] focus-visible:border-white/[0.22] focus-visible:bg-raised md:mb-2 md:w-72"
            />
          </div>

          {/* Grille des presents */}
          {d.enLigne.length === 0 ? (
            <p className="py-6 text-[14px] text-mist">Personne n’est connecté au cluster en ce moment.</p>
          ) : visibles.length === 0 ? (
            <p className="py-6 text-[14px] text-mist">Aucun étudiant trouvé pour «&nbsp;{recherche.trim()}&nbsp;».</p>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {visibles.map((p) => {
                const pair = pairParUser.get(p.userId)
                return (
                  <li key={p.userId} className="cv-auto">
                    <a
                      href={`https://profile.intra.42.fr/users/${encodeURIComponent(p.login)}`}
                      target="_blank"
                      rel="noopener"
                      className={`flex items-center justify-between gap-3 rounded-[8px] border px-4 py-3 transition-colors hover:border-white/[0.16] ${focus} ${
                        pair ? 'surface-v8-active border-white/[0.13] bg-raised' : 'surface-v8 border-white/[0.06] bg-night'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar url={p.imageUrl} login={p.login} />
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-bone">
                            <span className="truncate">{p.login}</span>
                            {pair && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-ember" />}
                          </span>
                          {pair && projetActif ? (
                            <span className={`truncate font-mono text-[11px] ${pair.etat === 'en_cours' ? 'text-ember' : 'text-bone/80'}`}>
                              {projetActif.nom} · {pair.etat === 'en_cours' ? 'en cours' : pair.note !== null ? `validé ${pair.note}` : 'validé'}
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] text-[#5C606D] tabular-nums">en ligne · {dureeEnLigne(p.debut)}</span>
                          )}
                        </div>
                      </div>
                      <span className={`shrink-0 font-mono text-[12.5px] ${pair ? 'text-ember' : 'text-bone'}`}>{p.poste}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[12px] text-[#5C606D]">
            <span>
              {visibles.length} étudiant{visibles.length > 1 ? 's' : ''} affiché{visibles.length > 1 ? 's' : ''}
              {q === '' && zoneActive !== 'tous' ? ` dans ${zoneActive}` : ''} · triés par rangée et poste
            </span>
            <span>Données en direct de l’intra 42 · cache 60&nbsp;s · aucune donnée conservée</span>
          </div>
        </section>
      </main>
    </div>
  )
}

function Squelette() {
  return (
    <main id="contenu-principal" className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-8 pb-24 md:px-10 md:py-10 md:pb-12">
      <p role="status" className="text-[13.5px] text-mist">
        Lecture de l'intra…
      </p>
      <div className="h-44 w-full rounded-[10px] border border-white/[0.06] bg-night motion-safe:animate-pulse" />
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-16 rounded-[8px] border border-white/[0.06] bg-night motion-safe:animate-pulse" />
        ))}
      </div>
    </main>
  )
}
