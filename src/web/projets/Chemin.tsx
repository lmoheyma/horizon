import { useMemo, useState } from 'react'
import type { Projets } from '../../partage/ecrans'
import { cheminLePlusCourt } from '../../partage/rncp/chemin'
import { evaluer, xpDeSlug } from '../../partage/rncp/evaluer'
import { SUITE, type OptionRncp } from '../../partage/rncp/regles'
import type { Plan } from '../../partage/rncp/types'
import { ecart, niveau } from './ChoixObjectif'

const milliers = new Intl.NumberFormat('fr-FR')

// Nom du catalogue, sinon forme lisible du slug (« piscine-symfony » → « Piscine symfony »).
export function nomProjet(slug: string, catalogue: Projets['rncp']['catalogue']): string {
  const nom = catalogue.find((p) => p.slug === slug)?.nom
  if (nom) return nom
  const lisible = slug.replace(/^42cursus-/, '').replace(/[-_]/g, ' ')
  return lisible.charAt(0).toUpperCase() + lisible.slice(1)
}

// Durée en semaines de 5 jours de travail, avec espaces insécables entre nombre et unité.
export function semaines(jours: number): string {
  const s = Math.round(jours / 5)
  return s < 1 ? 'moins d’une semaine' : s === 1 ? 'environ 1\u00A0semaine' : `environ ${s}\u00A0semaines`
}

export function Chemin({ option, rncp, plan, mettreDansLePlan, classe = '' }: { option: OptionRncp; rncp: Projets['rncp']; plan: Plan; mettreDansLePlan: (slugs: string[]) => void; classe?: string }) {
  const [ajoute, setAjoute] = useState(false)
  const chemin = useMemo(() => cheminLePlusCourt(option, rncp.etudiant, rncp.catalogue), [option, rncp])
  const slugs = [...new Set(option.blocs.flatMap((b) => b.projets))]
  const proposes = new Set(rncp.catalogue.map((p) => p.slug))
  // Le total compte 14 jours par projet sans durée connue (comme le calcul du chemin) ; on le dit.
  const sansDuree = chemin.ok ? chemin.projets.filter((s) => !chemin.enCours.includes(s) && rncp.catalogue.find((p) => p.slug === s)?.jours === null).length : 0
  // Barre téléphone : ce que donnerait le chemin ajouté au plan.
  const barre = chemin.ok && chemin.projets.length > 0 && (() => {
    const avec: Plan = { ...plan, ...Object.fromEntries(chemin.projets.map((s) => [s, 100 as const])) }
    const ev = evaluer(option, rncp.etudiant, avec, rncp.catalogue)
    return ev.valide ? `Titre validé · level ${niveau(ev.level)}` : ecart(option.id, rncp, avec)
  })()
  return (
    <section className={`flex flex-col gap-5 ${classe}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="titre-point font-titre text-[24px] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-bone lowercase md:text-[28px]">
            Le chemin le plus court
          </h2>
          {chemin.ok && chemin.projets.length > 0 && (
            <>
              <p className="text-[13.5px] text-mist">
                {chemin.projets.length}{'\u00A0'}projet{chemin.projets.length > 1 ? 's' : ''} · {semaines(chemin.jours)} d’après les durées de l’intra
                {sansDuree > 0 && ` · dont ${sansDuree} projet${sansDuree > 1 ? 's' : ''} sans durée connue`}
              </p>
              <p className="text-[12.5px] text-mist/80">Durées de l’intra, en jours de travail de 7{'\u00A0'}h.</p>
            </>
          )}
        </div>
        {chemin.ok && chemin.projets.length > 0 && (
          <button
            type="button"
            onClick={() => {
              mettreDansLePlan(chemin.projets)
              setAjoute(true)
            }}
            className="hidden cursor-pointer rounded-[8px] bg-bone px-4 py-2 text-[13.5px] font-medium text-ink transition-colors hover:bg-bone/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember md:block">
            Mettre dans mon plan
          </button>
        )}
      </div>
      <p aria-live="polite" className={ajoute ? 'text-[13px] text-ember' : 'sr-only'}>
        {ajoute ? 'Chemin ajouté à ton plan.' : ''}
      </p>
      {chemin.ok && chemin.projets.length === 0 ? (
        <p className="text-[14px] text-bone">Rien à ajouter&nbsp;: tes blocs sont déjà remplis.</p>
      ) : chemin.ok ? (
        <ol className="flex flex-col divide-y divide-white/[0.06] border-y border-white/[0.06]">
          {chemin.projets.map((slug, i) => {
            const p = rncp.catalogue.find((c) => c.slug === slug)!
            const equipe = p.seul ? 'Seul' : p.equipeMax !== null ? `Équipe jusqu’à ${p.equipeMax}` : null
            const blocs = [...option.blocs.filter((b) => b.projets.includes(slug)).map((b) => b.nom), ...(SUITE.includes(slug) ? ['Suite'] : [])]
            return (
              <li key={slug} className="flex items-start gap-4 py-4">
                <span className="mt-0.5 w-6 shrink-0 font-mono text-[12px] font-medium text-ember tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-display text-[16px] font-semibold tracking-[-0.01em] text-bone">{nomProjet(slug, rncp.catalogue)}</span>
                    {(equipe || p.sujet) && <span className="text-[13px] leading-snug text-mist">{[equipe, p.sujet].filter(Boolean).join(' · ')}</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:flex-nowrap md:gap-5">
                    <span className="flex flex-wrap gap-1.5">
                      {blocs.map((b) => (
                        <span key={b} className="rounded-[4px] border border-white/[0.07] bg-raised px-2 py-0.5 text-[11.5px] text-bone/90">
                          {b}
                        </span>
                      ))}
                    </span>
                    <span className="font-mono text-[12.5px] text-mist tabular-nums md:w-16">
                      {chemin.enCours.includes(slug) ? 'en cours' : p.jours === null ? '—' : `${p.jours}\u00A0j`}
                    </span>
                    <span className="font-mono text-[12.5px] text-bone tabular-nums md:w-24 md:text-right">
                      {milliers.format(xpDeSlug(slug, rncp.catalogue))}&nbsp;XP
                    </span>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="text-[14px] text-bone">
          Impossible de compléter {chemin.blocImpossible === 'suite' ? 'la Suite' : `le bloc ${option.blocs.find((b) => b.id === chemin.blocImpossible)?.nom ?? chemin.blocImpossible}`} avec les projets proposés sur ton campus.
        </p>
      )}
      <details className="text-[13px] text-mist">
        <summary className="cursor-pointer rounded-[4px] hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember">
          Voir les {slugs.length} projets de l’option
        </summary>
        <ul className="mt-3 grid gap-1.5 border-t border-white/[0.06] pt-3 md:grid-cols-2">
          {slugs.map((s) => (
            <li key={s} className={proposes.has(s) ? 'text-bone/90' : 'text-mist/55'}>
              {nomProjet(s, rncp.catalogue)}
              {!proposes.has(s) && ' · pas proposé sur ton campus'}
            </li>
          ))}
        </ul>
      </details>
      {barre && (
        <div className="palette-ombre fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 rounded-[8px] border border-white/[0.1] bg-[#111318] p-3 md:hidden">
          <div className="flex min-w-0 flex-col">
            <span className="text-[10.5px] font-medium tracking-[0.12em] text-mist uppercase">Avec ce chemin</span>
            <span className="truncate text-[13.5px] text-bone">{barre}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              mettreDansLePlan(chemin.ok ? chemin.projets : [])
              setAjoute(true)
            }}
            className="shrink-0 cursor-pointer rounded-[8px] bg-bone px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-bone/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember">
            Mettre dans mon plan
          </button>
        </div>
      )}
    </section>
  )
}
