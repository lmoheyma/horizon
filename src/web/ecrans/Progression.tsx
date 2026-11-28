import { useEffect, useState, type ReactNode } from 'react'
import type { Progression as Donnees } from '../../partage/ecrans'
import { ErreurHttp, lireProgression } from '../api'
import { BandeauDegrade, useRelecture } from '../composants/BandeauDegrade'
import { BarreHaute } from '../composants/BarreHaute'
import { CourbeNiveau } from '../composants/CourbeNiveau'
import { useSession } from '../useSession'
import { Incident } from './Incident'

const milliers = new Intl.NumberFormat('fr-FR')
const heures = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const jour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

export function Progression() {
  const { recharger } = useSession()
  const [d, setD] = useState<Donnees | undefined | 'incident'>(undefined)
  const charger = () => {
    setD(undefined)
    lireProgression().then(setD, (e) => {
      if (e instanceof ErreurHttp && e.status === 401) recharger()
      else setD('incident')
    })
  }
  useEffect(charger, [])
  useRelecture(d !== undefined && d !== 'incident' && d.perime !== null, () =>
    lireProgression().then(setD, (e) => e instanceof ErreurHttp && e.status === 401 && recharger()),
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
  return (
    <div className="pb-24 md:pb-12">
      {d.perime && <BandeauDegrade age={d.perime.age} />}
      <main id="contenu-principal" className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-8 md:px-10 md:py-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex flex-col gap-1.5">
            <h1 className="titre-point font-titre text-[36px] leading-[38px] font-extrabold tracking-[-0.045em] text-bone lowercase sm:text-[42px] sm:leading-[44px]">
              Progression
            </h1>
            <p className="text-[14px] text-mist">Ton rythme au cluster et l’évolution de ton cursus.</p>
          </div>
          {d.celebration && (
            <div
              role="status"
              className="surface-v8 flex items-center gap-2.5 self-start rounded-[6px] border border-white/[0.07] bg-night px-3.5 py-2 md:self-auto"
            >
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-ember" />
              <p className="text-[13px] font-medium text-bone">{d.celebration}</p>
            </div>
          )}
        </div>

        {/* Rail 4 indicateurs separes par filets */}
        <dl className="surface-v8 grid grid-cols-2 overflow-hidden rounded-[10px] border border-white/[0.07] bg-night md:grid-cols-4">
          <Stat
            legende="Level"
            valeur={d.sansCursus ? '—' : d.niveau.toFixed(2)}
            detail={d.sansCursus ? 'hors cursus 42' : 'cursus 42'}
            classe="border-r border-b border-white/[0.06] md:border-b-0"
          />
          <Stat
            legende="XP cumulé"
            valeur={milliers.format(d.xp)}
            detail={`${d.nbValides} projet${d.nbValides > 1 ? 's' : ''} validé${d.nbValides > 1 ? 's' : ''}`}
            classe="border-b border-white/[0.06] md:border-r md:border-b-0"
          />
          <Stat
            legende="Au cluster · 5 sem."
            valeur={`${heures.format(d.heuresCinqSemaines)}\u00A0h`}
            detail={`${heures.format(d.heuresSemaineEnCours)}\u00A0h cette sem.`}
            classe="border-r border-white/[0.06]"
          />
          <Stat
            legende="Série en cours"
            valeur={`${d.serieJours}\u00A0j`}
            detail={`record ${d.record}\u00A0j`}
            accent={d.serieJours > 0}
          />
        </dl>

        {d.sansCursus && <p className="text-[13.5px] text-mist">Pas de cursus 42 sur ce compte.</p>}

        {/* Courbe d'evolution du level */}
        <section className="surface-v8 flex flex-col gap-5 rounded-[10px] border border-white/[0.07] bg-night p-5 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">Évolution du level</h2>
            {d.validesRecents[0] && (
              <p className="font-mono text-[11.5px] text-mist">
                dernier&nbsp;: <span className="text-bone">{d.validesRecents[0].nom}</span>
              </p>
            )}
          </div>
          <CourbeNiveau points={d.courbe} />
        </section>

        {/* Bas : Validations recentes + Presence au cluster */}
        <div className="grid gap-4 lg:grid-cols-12">
          <section className="surface-v8 flex flex-col justify-between gap-4 rounded-[10px] border border-white/[0.07] bg-night p-5 md:p-6 lg:col-span-7">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">Validés récemment · {d.nbValides}</h2>
              {d.nbValides > d.validesRecents.length && (
                <a
                  href="https://profile.intra.42.fr/"
                  target="_blank"
                  rel="noopener"
                  className={`rounded-[4px] text-[12px] text-[#7C808D] transition-colors hover:text-bone ${focus}`}
                >
                  Voir les {d.nbValides - d.validesRecents.length} autres sur l’intra ↗
                </a>
              )}
            </div>
            {d.validesRecents.length === 0 ? (
              <p className="border-t border-white/[0.06] pt-4 text-[13.5px] text-mist">Aucun projet validé pour l’instant.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {d.validesRecents.map((v, i) => (
                  <li key={`${v.nom}-${v.date}-${i}`} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="min-w-0 truncate text-[14px] font-medium text-bone">{v.nom}</span>
                    <span className="flex shrink-0 items-baseline gap-5 font-mono text-[12px] tabular-nums">
                      <span className="text-mist">{jour.format(new Date(v.date))}</span>
                      {v.note !== null && (
                        <span className={`w-16 text-right ${v.note > 100 ? 'text-ember' : 'text-bone'}`}>{v.note}/100</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-v8 flex flex-col justify-between gap-5 rounded-[10px] border border-white/[0.07] bg-night p-5 md:p-6 lg:col-span-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">Heures par semaine</h2>
              <span className="font-mono text-[11.5px] text-mist">5 dernières sem.</span>
            </div>
            <Heures heures={d.heuresParSemaine} />
            {d.heuresParSemaine.every((h) => h === 0) && (
              <p className="text-[13px] text-mist">Pas de session au cluster ces 5&nbsp;semaines.</p>
            )}
            <RubanJours parJour={d.parJour} serieJours={d.serieJours} />
          </section>
        </div>
      </main>
    </div>
  )
}

function Stat({ legende, valeur, detail, accent = false, classe = '' }: { legende: string; valeur: ReactNode; detail: string; accent?: boolean; classe?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 p-5 md:p-6 ${classe}`}>
      <dt className="text-[10.5px] font-medium tracking-[0.12em] text-mist uppercase">{legende}</dt>
      <dd className={`font-titre text-[28px] leading-none font-extrabold tracking-[-0.04em] tabular-nums md:text-[34px] ${accent ? 'text-ember' : 'text-bone'}`}>
        {valeur}
      </dd>
      <dd className="font-mono text-[11.5px] text-[#5C606D] tabular-nums">{detail}</dd>
    </div>
  )
}

const ETIQUETTES_SEMAINES = ['S-4', 'S-3', 'S-2', 'S-1', 'en cours']

function Heures({ heures: liste }: { heures: number[] }) {
  const max = Math.max(1, ...liste)
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-3 font-mono text-[11px] tabular-nums">
        {liste.map((h, i) => (
          <span key={i} className={`text-center ${i === liste.length - 1 ? 'text-ember' : 'text-[#5C606D]'}`}>
            {heures.format(h)}&nbsp;h
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${liste.length * 44} 84`} role="img" aria-label="Heures par semaine" className="h-24 w-full">
        {liste.map((h, i) => {
          const hauteur = Math.max(3, (h / max) * 78)
          return (
            <rect
              key={i}
              x={i * 44 + 4}
              y={82 - hauteur}
              width="36"
              height={hauteur}
              rx="3"
              className={i === liste.length - 1 ? 'fill-ember' : 'fill-bone/20'}
            />
          )
        })}
      </svg>
      <div className="grid grid-cols-5 gap-3 font-mono text-[10.5px] tabular-nums">
        {liste.map((_, i) => (
          <span key={i} className={`text-center ${i === liste.length - 1 ? 'text-bone' : 'text-[#5C606D]'}`}>
            {ETIQUETTES_SEMAINES[i] ?? `S-${liste.length - 1 - i}`}
          </span>
        ))}
      </div>
    </div>
  )
}

function classeJour(h: number, enSerie: boolean): string {
  if (h <= 0) return 'bg-raised'
  if (enSerie) return h >= 5 ? 'bg-ember' : h >= 2 ? 'bg-ember/70' : 'bg-ember/45'
  return h >= 5 ? 'bg-bone/55' : h >= 2 ? 'bg-bone/35' : 'bg-bone/18'
}

function RubanJours({ parJour, serieJours }: { parJour: Donnees['parJour']; serieJours: number }) {
  // Les derniers `serieJours` actifs (en partant d'aujourd'hui ou hier) prennent la teinte ember.
  const finSerie = parJour.length - 1 - (parJour[parJour.length - 1]?.heures === 0 && serieJours > 0 ? 1 : 0)
  const debutSerie = finSerie - serieJours + 1
  return (
    <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10.5px] font-medium tracking-[0.12em] text-mist uppercase">14 derniers jours</span>
        <span className="font-mono text-[11px] text-mist tabular-nums">
          {serieJours > 0 ? `${serieJours}\u00A0j consécutif${serieJours > 1 ? 's' : ''}` : 'aucune série active'}
        </span>
      </div>
      <div className="grid grid-cols-14 gap-1.5" role="img" aria-label={`Activité des 14 derniers jours, série de ${serieJours} jours`}>
        {parJour.map((j, i) => {
          const enSerie = serieJours > 0 && i >= debutSerie && i <= finSerie
          return (
            <span
              key={j.jour}
              title={`${j.jour} : ${heures.format(j.heures)} h`}
              className={`h-3.5 rounded-[3px] ${classeJour(j.heures, enSerie)}`}
            />
          )
        })}
      </div>
    </div>
  )
}

function Squelette() {
  return (
    <main id="contenu-principal" className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-8 pb-24 md:px-10 md:py-10 md:pb-12">
      <p role="status" className="text-[13.5px] text-mist">
        Lecture de l'intra…
      </p>
      <div className="grid grid-cols-2 overflow-hidden rounded-[10px] border border-white/[0.06] bg-night md:grid-cols-4">
        {['Level', 'XP cumulé', 'Au cluster', 'Série en cours'].map((l) => (
          <div key={l} className="flex flex-col gap-3 border-r border-white/[0.06] p-6 last:border-r-0">
            <span className="text-[10.5px] font-medium tracking-[0.12em] text-mist uppercase">{l}</span>
            <span className="block h-8 w-24 rounded-[4px] bg-raised motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="h-52 w-full rounded-[10px] border border-white/[0.06] bg-night motion-safe:animate-pulse" />
    </main>
  )
}
