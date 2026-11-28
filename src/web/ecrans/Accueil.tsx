import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Accueil as Donnees, Entree, ProjetAccueil } from '../../partage/ecrans'
import { evaluer } from '../../partage/rncp/evaluer'
import { OPTIONS } from '../../partage/rncp/regles'
import { ErreurHttp, lireAccueil } from '../api'
import { BandeauDegrade, useRelecture } from '../composants/BandeauDegrade'
import { BarreHaute } from '../composants/BarreHaute'
import { lireEtats, progressionProjet } from '../docs/progression'
import { Jauge } from '../projets/Blocs'
import { ecart, niveau } from '../projets/ChoixObjectif'
import { lireObjectif, lirePlan } from '../projets/stockage'
import { useSession } from '../useSession'
import { Incident } from './Incident'

// A 7 jours ou moins, le compte a rebours du blackhole prend le rose.
const PROCHE = 7
const milliers = new Intl.NumberFormat('fr-FR')

export function Accueil() {
  const { recharger } = useSession()
  // undefined = chargement, 'incident' = intra ou reseau en erreur
  const [d, setD] = useState<Donnees | undefined | 'incident'>(undefined)
  const charger = () => {
    setD(undefined)
    lireAccueil().then(setD, (e) => {
      if (e instanceof ErreurHttp && e.status === 401) recharger()
      else setD('incident')
    })
  }
  useEffect(charger, [])
  // Perime : relecture discrete, la vue reste affichee ; un echec garde la valeur perimee.
  useRelecture(d !== undefined && d !== 'incident' && d.perime !== null, () =>
    lireAccueil().then(setD, (e) => e instanceof ErreurHttp && e.status === 401 && recharger()),
  )
  if (d === 'incident') return <Incident reessayer={charger} />
  return (
    <>
      <BarreHaute />
      {d ? <Corps d={d} /> : <Squelette />}
    </>
  )
}

function Corps({ d }: { d: Donnees }) {
  // Le projet a reprendre : le plus recent en cours, hors examen (rien a comprendre a l'avance).
  const principal = d.enCours.find((p) => p.statut === 'en_cours' && !p.examen) ?? null
  const autres = d.enCours.filter((p) => p !== principal)
  return (
    <div className="pb-20 md:pb-10">
      {d.perime && <BandeauDegrade age={d.perime.age} />}
      <main id="contenu-principal" className="mx-auto flex max-w-[1160px] flex-col gap-6 px-6 py-8 lg:px-12 lg:py-10">
        <Correction correction={d.correction} />

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Principal projet={principal} />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-4">
            <CarteBlackhole blackhole={d.sansCursus ? null : d.blackhole} />
            <Objectif rncp={d.rncp} />
          </div>
        </div>

        {autres.length > 0 && (
          <section className="flex flex-col gap-2 pt-2">
            <h2 className="pb-1 text-[12px] font-medium text-[#5C606D]">Aussi en cours</h2>
            <div className="flex flex-col border-b border-white/[0.06]">
              {autres.map((p) => (
                <Autre key={p.projetId} p={p} />
              ))}
            </div>
          </section>
        )}

        <div className="flex items-center justify-between pt-2 text-[12px] text-[#4C505C]">
          <Link to="/confidentialite" className={`rounded-[4px] transition-colors hover:text-bone ${focus}`}>
            Confidentialité
          </Link>
          <span className="hidden font-mono sm:inline">⌘K</span>
        </div>
      </main>
    </div>
  )
}

const heureParis = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })

function Correction({ correction }: { correction: Entree | null }) {
  return (
    <div className="flex min-h-12 flex-col justify-center gap-1 rounded-[6px] border border-white/[0.06] bg-night px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${correction ? 'bg-ember' : 'bg-[#4C505C]'}`} />
        <p className="truncate text-[13px] font-medium text-bone">
          {correction ? correction.titre : 'Aucune correction prévue aujourd’hui.'}
        </p>
      </div>
      {correction && (
        <>
          <p className="truncate pl-4 text-[13px] text-mist sm:pl-0">
            {heureParis.format(Date.parse(correction.debut))} · {correction.sousTitre}
          </p>
          <a
            href={correction.lienIntra}
            target="_blank"
            rel="noopener"
            className={`pl-4 text-[12px] whitespace-nowrap text-[#9A9EA9] transition-colors hover:text-bone sm:ml-auto sm:pl-0 ${focus}`}
          >
            Ouvrir dans l’intra <span aria-hidden="true">↗</span>
          </a>
        </>
      )}
    </div>
  )
}

function Carte({ titre, baliseTitre = 'h2', className = '', children }: { titre: string; baliseTitre?: 'p' | 'h2'; className?: string; children: ReactNode }) {
  const Titre = baliseTitre
  return (
    <section className={`surface-v8 flex flex-col justify-between gap-4 rounded-[10px] border border-white/[0.07] bg-night p-6 ${className}`}>
      <Titre className="text-[11px] font-medium tracking-label text-mist uppercase">{titre}</Titre>
      {children}
    </section>
  )
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'
const bouton =
  'inline-flex h-11 items-center gap-2.5 self-start rounded-[8px] bg-bone px-5 font-titre text-[14px] font-bold tracking-[-0.015em] text-ink transition-colors hover:bg-bone/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

function Principal({ projet }: { projet: ProjetAccueil | null }) {
  const { me } = useSession()
  if (!projet) {
    return (
      <Carte titre="TU BOSSES SUR" baliseTitre="p" className="h-full md:p-9">
        <div className="flex flex-col gap-6">
          <h1 className="font-titre text-[36px] leading-[40px] font-extrabold tracking-[-0.045em] text-balance lowercase text-bone sm:text-[46px] sm:leading-[48px]">
            Aucun projet en cours.
          </h1>
          <Link to="/comprendre" className={bouton}>
            Parcourir les concepts →
          </Link>
        </div>
      </Carte>
    )
  }
  const docs = projet.docs
  const p = docs && progressionProjet(docs, lireEtats(me.login))
  return (
    <section className="surface-v8 flex h-full flex-col justify-between gap-8 rounded-[10px] border border-white/[0.07] bg-night p-6 md:p-9">
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[11px] font-medium tracking-label text-mist uppercase">TU BOSSES SUR</p>
          {docs && p && (
            <p className="font-mono text-[12px] text-mist tabular-nums">
              {/* 0 ou 1 : singulier, a la francaise. */}
              {p.compris} concept{p.compris > 1 ? 's' : ''} sur {p.total} compris
            </p>
          )}
        </div>

        <h1 className="titre-point font-titre text-[40px] leading-[44px] font-extrabold tracking-[-0.05em] text-balance lowercase text-bone sm:text-[52px] sm:leading-[54px]">
          {projet.nom}
        </h1>

        {docs && p && (
          <svg viewBox="0 0 100 3" preserveAspectRatio="none" aria-hidden="true" className="h-[3px] w-full">
            <rect width="100" height="3" rx="1.5" className="fill-white/[0.08]" />
            <rect width={p.total ? (p.compris / p.total) * 100 : 0} height="3" rx="1.5" className="fill-ember" />
          </svg>
        )}
      </div>

      {!docs || !p ? (
        <div className="flex flex-col gap-4 border-t border-white/[0.06] pt-6">
          <p className="text-body text-mist">Pas encore de fiches pour ce projet.</p>
          {/* Sans ce lien, un student hors des projets couverts ne decouvre jamais Comprendre. */}
          <Link to="/comprendre" className={`self-start rounded-[4px] text-body font-medium text-bone underline-offset-4 hover:underline ${focus}`}>
            Voir les projets déjà expliqués →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6 border-t border-white/[0.06] pt-6">
          <div className="flex flex-wrap items-center gap-5">
            {p.reprendre ? (
              <Link to={`/comprendre/${docs.projet}/${p.reprendre.slug}`} className={bouton}>
                {p.compris === 0 ? 'Commencer' : 'Reprendre'}&nbsp;: {p.reprendre.titre} →
              </Link>
            ) : (
              <Link to={`/comprendre/${docs.projet}`} className={bouton}>
                Revoir les concepts →
              </Link>
            )}
            <Link to={`/comprendre/${docs.projet}`} className={`rounded-[4px] text-[13px] text-mist transition-colors hover:text-bone ${focus}`}>
              Voir les {p.total}&nbsp;concepts
            </Link>
          </div>
        </div>
      )}
    </section>
  )
}

// Un examen n'a pas de concepts a preparer : ni lien, ni detail intra.
function Autre({ p }: { p: ProjetAccueil }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-white/[0.06] py-3.5">
      {p.examen ? (
        <p className="min-w-0 truncate text-[15px] font-medium text-bone">{p.nom}</p>
      ) : (
        <Link to={`/comprendre/${p.slug}`} state={{ nom: p.nom }} className={`min-w-0 truncate rounded-[4px] text-[15px] font-medium text-bone transition-colors hover:text-ember ${focus}`}>
          {p.nom}
        </Link>
      )}
      <div className="flex shrink-0 items-center gap-6">
        <p className="text-[13px] text-mist">{p.examen ? 'Examen' : p.detail}</p>
        {!p.examen && p.xp > 0 && <span className="hidden font-mono text-[12px] text-[#5C606D] tabular-nums sm:inline">{milliers.format(p.xp)}&nbsp;XP</span>}
      </div>
    </div>
  )
}

function Objectif({ rncp }: { rncp: Donnees['rncp'] }) {
  const { me } = useSession()
  const option = OPTIONS.find((o) => o.id === lireObjectif(me.login))
  const plan = option ? lirePlan(me.login) : {}
  const ev = option ? evaluer(option, rncp.etudiant, plan, rncp.catalogue) : null
  return (
    <Carte titre="TON OBJECTIF" className="flex-1">
      {option && ev ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Link to="/projets" className={`self-start rounded-[4px] font-titre text-[18px] font-bold tracking-[-0.025em] text-bone transition-colors hover:text-ember ${focus}`}>
              {option.titre} · {option.nom}
            </Link>
            <p className="text-[13px] text-mist">{ecart(option.id, rncp)}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Jauge valide={rncp.etudiant.level} plan={ev.level} min={option.level} />
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-mono text-mist tabular-nums">
                {niveau(rncp.etudiant.level)} → <span className="text-bone">{niveau(ev.level)}</span>
              </span>
              <Link to="/projets" className={`rounded-[4px] font-medium text-bone hover:text-ember ${focus}`}>
                Voir le plan →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <Link to="/projets" className={`self-start rounded-[4px] font-titre text-[17px] font-bold tracking-[-0.02em] text-bone transition-colors hover:text-ember ${focus}`}>
          Choisis ton objectif RNCP →
        </Link>
      )}
    </Carte>
  )
}

const dateLongue = (iso: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.parse(iso))

function CarteBlackhole({ blackhole }: { blackhole: Donnees['blackhole'] }) {
  const n = blackhole?.joursRestants ?? 0
  return (
    <Carte titre="BLACKHOLE" className="flex-1">
      {!blackhole ? (
        <p className="font-titre text-[22px] font-bold tracking-[-0.03em] text-bone">Pas de blackhole</p>
      ) : blackhole.passe ? (
        <p className="font-titre text-[22px] font-bold tracking-[-0.03em] text-bone">Passé le {dateLongue(blackhole.date)}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className={`font-titre text-[32px] leading-9 font-extrabold tracking-[-0.04em] tabular-nums ${n <= PROCHE ? 'text-rose' : 'text-bone'}`}>
              {n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `Dans ${n} jours`}
            </p>
            <p className="shrink-0 font-mono text-[12px] text-mist">{dateLongue(blackhole.date)}</p>
          </div>
          {/* Mini arc Horizon signature */}
          <svg viewBox="0 0 284 34" className="h-8 w-full" aria-hidden="true">
            <path d="M8 26 Q 142 -10 276 26" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" strokeDasharray="2 4" />
            <line x1="0" y1="26" x2="284" y2="26" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            <circle cx={n <= PROCHE ? 248 : 182} cy={n <= PROCHE ? 20 : 11} r="4.5" fill={n <= PROCHE ? '#FF4D6D' : '#FF7A1A'} />
            <circle cx="276" cy="26" r="3.5" fill="#08090C" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          </svg>
        </div>
      )}
    </Carte>
  )
}

// La forme de l'ecran pendant la lecture : aucun chiffre.
function Squelette() {
  return (
    <div className="pb-20 md:pb-10">
      <main id="contenu-principal" className="mx-auto flex max-w-[1160px] flex-col gap-6 px-6 py-8 lg:px-12 lg:py-10">
        <div className="flex min-h-12 items-center gap-4 rounded-[6px] border border-white/[0.06] bg-night px-4">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-rule" />
          <div className="h-3 w-full max-w-96 rounded-[3px] bg-rule motion-safe:animate-pulse" />
        </div>
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-5 rounded-[10px] border border-white/[0.06] bg-night p-6 motion-safe:animate-pulse md:p-9 lg:col-span-8">
            <p role="status" className="text-[11px] tracking-label text-mist uppercase">
              Lecture de l’intra…
            </p>
            <div className="h-10 w-56 rounded bg-rule" />
            <div className="h-1 w-full rounded bg-rule" />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-4">
            <div className="h-36 rounded-[10px] border border-white/[0.06] bg-night motion-safe:animate-pulse" />
            <div className="h-36 rounded-[10px] border border-white/[0.06] bg-night motion-safe:animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  )
}
