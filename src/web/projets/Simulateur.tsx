import { useRef, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router'
import type { Projets } from '../../partage/ecrans'
import { evaluer, xpDeSlug } from '../../partage/rncp/evaluer'
import { OPTIONS, PISCINES, PREDECESSEURS, SUITE, type OptionRncp } from '../../partage/rncp/regles'
import type { Plan } from '../../partage/rncp/types'
import { normaliser } from '../composants/Palette'
import { nomProjet } from './Chemin'
import { ecart } from './ChoixObjectif'
import { Jauge } from './Blocs'
import { Coche, Conditions } from './Conditions'
import { milliers, niveau } from '../format'

const NOTES = [80, 100, 125] as const
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'
// Au-dela du dernier seuil de la table (level 21), le level est extrapole.
const FIN_DE_TABLE = 21

type Props = { option: OptionRncp; rncp: Projets['rncp']; plan: Plan; changer: (plan: Plan) => void; fermer: () => void }

export function Simulateur({ option, rncp, plan, changer, fermer }: Props) {
  const [params, setParams] = useSearchParams()
  const [planPrecedent, setPlanPrecedent] = useState<Plan | null>(null)
  const refsOnglets = useRef<(HTMLButtonElement | null)[]>([])
  const { catalogue, etudiant } = rncp
  const { valides } = etudiant
  const parSlug = new Map(catalogue.map((p) => [p.slug, p]))
  const noteReelle = (slug: string) => valides[slug] ?? (PISCINES[slug] ? valides[PISCINES[slug].dernier] : undefined)
  const coches = Object.keys(plan).filter((s) => parSlug.has(s) && noteReelle(s) === undefined)

  // Un projet sous son premier bloc seulement ; la Suite ; « Autres projets » pour le reste du cursus.
  const vus = new Set<string>()
  const prendre = (slugs: readonly string[]) => slugs.filter((s) => parSlug.has(s) && !vus.has(s) && vus.add(s))
  const groupes = [...option.blocs.map((b) => ({ nom: b.nom, bloc: b, slugs: prendre(b.projets) })), { nom: 'Suite', bloc: null, slugs: prendre(SUITE) }]
  const sousProjets = new Set(Object.entries(PISCINES).flatMap(([p, { sousProjets }]) => (parSlug.has(p) ? sousProjets : [])))
  groupes.push({ nom: 'Autres projets', bloc: null, slugs: prendre(catalogue.map((p) => p.slug).filter((s) => !sousProjets.has(s))) })

  const ongletBrut = Number(params.get('onglet') ?? '0')
  const onglet = Number.isInteger(ongletBrut) && ongletBrut >= 0 && ongletBrut < groupes.length ? ongletBrut : 0
  const recherche = params.get('q') ?? ''
  const setOnglet = (i: number) =>
    setParams(
      (p) => {
        const suivant = new URLSearchParams(p)
        if (i === 0) suivant.delete('onglet')
        else suivant.set('onglet', String(i))
        return suivant
      },
      { replace: true },
    )
  const setRecherche = (v: string) =>
    setParams(
      (p) => {
        const suivant = new URLSearchParams(p)
        if (v === '') suivant.delete('q')
        else suivant.set('q', v)
        return suivant
      },
      { replace: true },
    )

  const q = normaliser(recherche.trim())
  const trouve = (slug: string) => {
    const p = parSlug.get(slug)!
    return q === '' || normaliser(`${p.nom} ${p.sujet ?? ''}`).includes(q)
  }
  // Recherche : tous les groupes ; sinon l'onglet choisi. Les projets déjà validés passent en fin de liste.
  const affiches = (q === '' ? [groupes[onglet]!] : groupes).map((g) => ({
    ...g,
    visibles: g.slugs.filter(trouve).sort((a, b) => Number(noteReelle(a) !== undefined) - Number(noteReelle(b) !== undefined)),
  }))

  const modifierPlan = (suivant: Plan) => {
    setPlanPrecedent(null)
    changer(suivant)
  }
  const toutDecocher = () => {
    if (coches.length === 0) return
    setPlanPrecedent(plan)
    changer({})
  }
  const annulerVidage = () => {
    if (!planPrecedent) return
    changer(planPrecedent)
    setPlanPrecedent(null)
  }
  const basculer = (slug: string) => {
    if (noteReelle(slug) !== undefined) return
    const { [slug]: retire, ...reste } = plan
    modifierPlan(retire === undefined ? { ...plan, [slug]: 100 } : reste)
  }
  const toucheOnglet = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let cible: number | null = null
    if (e.key === 'ArrowRight') cible = (i + 1) % groupes.length
    else if (e.key === 'ArrowLeft') cible = (i - 1 + groupes.length) % groupes.length
    else if (e.key === 'Home') cible = 0
    else if (e.key === 'End') cible = groupes.length - 1
    if (cible === null) return
    e.preventDefault()
    setOnglet(cible)
    refsOnglets.current[cible]?.focus()
  }
  const toucheNote = (e: KeyboardEvent<HTMLButtonElement>, slug: string, idx: number) => {
    let cible: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') cible = (idx + 1) % NOTES.length
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') cible = (idx - 1 + NOTES.length) % NOTES.length
    if (cible === null) return
    e.preventDefault()
    modifierPlan({ ...plan, [slug]: NOTES[cible]! })
    const groupe = e.currentTarget.parentElement
    ;(groupe?.children[cible] as HTMLElement | undefined)?.focus()
  }
  const ouCompte = (slug: string, groupe: string) =>
    [...option.blocs.filter((b) => b.projets.includes(slug)).map((b) => b.nom), ...(SUITE.includes(slug) ? ['Suite'] : [])].filter((n) => n !== groupe)
  const verrou = (slug: string) => {
    const pre = PREDECESSEURS[slug]
    if (!pre || pre.some((s) => valides[s] !== undefined || plan[s] !== undefined)) return null
    return nomProjet(pre.find((s) => parSlug.has(s)) ?? pre[0]!, catalogue)
  }

  const avant = evaluer(option, etudiant, {}, catalogue)
  const ev = evaluer(option, etudiant, plan, catalogue)
  const remplis = (o: OptionRncp, p: Plan) => evaluer(o, etudiant, p, catalogue).blocs.filter((b) => b.rempli).length
  const aideAussi = OPTIONS.filter((o) => o.id !== option.id)
    .map((o) => ({ o, apres: remplis(o, plan) }))
    .filter(({ o, apres }) => apres > remplis(o, {}))
  const etatBloc = (id: string) => ev.blocs.find((b) => b.id === id)
  const avantBloc = (id: string) => avant.blocs.find((b) => b.id === id)

  return (
    <>
      <div className="border-b border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-end justify-between gap-4 px-5 pt-8 pb-6 md:px-10">
          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">
              Simulateur · {option.titre} · {option.nom}
            </p>
            <h1 className="titre-point font-titre text-[32px] leading-[1.06] font-extrabold tracking-[-0.035em] text-balance text-bone lowercase md:text-[40px]">
              Ton plan
            </h1>
            <p className="text-[13.5px] text-mist">
              {pluriel(coches.length, 'projet')} dans ton plan · Tu peux ajouter des projets verrouillés · Enregistré dans ce navigateur
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div aria-live="polite" className="flex items-center gap-2 text-[13px] text-mist">
              {planPrecedent && (
                <>
                  <span>Plan vidé.</span>
                  <button
                    type="button"
                    onClick={annulerVidage}
                    className={`cursor-pointer rounded-[8px] border border-ember/50 px-3 py-1.5 text-[13px] text-ember transition-colors hover:bg-ember/10 ${focus}`}
                  >
                    Annuler
                  </button>
                </>
              )}
            </div>
            <button
              type="button"
              disabled={coches.length === 0}
              onClick={toutDecocher}
              className={`cursor-pointer rounded-[8px] border border-white/[0.08] px-3.5 py-2 text-[13px] text-mist transition-colors hover:border-white/[0.16] hover:text-bone disabled:cursor-default disabled:opacity-45 disabled:hover:border-white/[0.08] disabled:hover:text-mist ${focus}`}
            >
              Tout décocher
            </button>
            <button
              type="button"
              onClick={fermer}
              className={`cursor-pointer rounded-[8px] border border-white/[0.1] bg-raised px-4 py-2 text-[13px] font-medium text-bone transition-colors hover:border-white/[0.18] hover:bg-white/[0.06] ${focus}`}
            >
              Revenir à l’objectif
            </button>
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-5 py-7 pb-40 md:px-10 lg:flex-row lg:items-start lg:pb-10">
        <div className="flex min-w-0 flex-col gap-5 lg:flex-1">
          <div className="flex flex-col gap-4">
            <input
              type="search"
              name="recherche"
              autoComplete="off"
              spellCheck={false}
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              aria-label="Chercher un projet ou un sujet"
              placeholder="Chercher dans tout le cursus…"
              className="rounded-[6px] border border-white/[0.08] bg-night px-3.5 py-2.5 text-[13.5px] text-bone outline-none transition-colors placeholder:text-mist/75 focus-visible:border-white/[0.22] focus-visible:bg-raised"
            />
            {q === '' && (
              <div
                role="tablist"
                aria-label="Groupes de projets"
                className="-mx-5 flex gap-1 overflow-x-auto border-b border-white/[0.06] px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
              >
                {groupes.map((g, i) => {
                  const n = g.slugs.filter((s) => plan[s] !== undefined && noteReelle(s) === undefined).length
                  const rempli = g.bloc && etatBloc(g.bloc.id)?.rempli
                  const actif = onglet === i
                  return (
                    <button
                      key={g.nom}
                      ref={(el) => {
                        refsOnglets.current[i] = el
                      }}
                      id={`sim-onglet-${i}`}
                      type="button"
                      role="tab"
                      tabIndex={actif ? 0 : -1}
                      aria-selected={actif}
                      aria-controls={`sim-panneau-${i}`}
                      onClick={() => setOnglet(i)}
                      onKeyDown={(e) => toucheOnglet(e, i)}
                      className={`-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] transition-colors ${focus} ${
                        actif ? 'border-ember font-medium text-bone' : 'border-transparent text-mist hover:text-bone'
                      }`}
                    >
                      {rempli && <Coche classe="text-ember" label="bloc rempli" />}
                      <span>{g.nom}</span>
                      {n > 0 && (
                        <span className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${actif ? 'bg-white/[0.1] text-bone' : 'bg-white/[0.05] text-mist'}`}>
                          {n}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          {q !== '' && affiches.every((g) => g.visibles.length === 0) && (
            <p role="status" className="text-[13.5px] text-mist">
              Aucun projet ne correspond à «{'\u00A0'}{recherche.trim()}{'\u00A0'}».
            </p>
          )}
          {affiches.map(({ nom, bloc, visibles }) => {
            if (visibles.length === 0) return q === '' ? <p key={nom} className="text-[13.5px] text-mist">Aucun projet de ce groupe sur ton campus.</p> : null
            const b = bloc && etatBloc(bloc.id)
            const a = bloc && avantBloc(bloc.id)
            return (
              <section
                key={nom}
                id={q === '' ? `sim-panneau-${onglet}` : undefined}
                role={q === '' ? 'tabpanel' : undefined}
                aria-label={nom}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">{nom}</h2>
                    <span className="font-mono text-[12px] text-mist tabular-nums">
                      {pluriel(visibles.length, 'projet')}
                      {bloc && ` · ${bloc.projetsMin} et ${milliers.format(bloc.xpMin)}\u00A0XP demandés`}
                    </span>
                  </div>
                  {b && a && (
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <Jauge valide={a.xp} plan={b.xp} min={b.xpMin} />
                      </div>
                      <span className="font-mono text-[11.5px] text-mist tabular-nums">
                        {milliers.format(b.xp)}&nbsp;XP · {b.projets.length} / {b.projetsMin}
                      </span>
                    </div>
                  )}
                </div>
                <ul className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
                  {visibles.map((slug) => {
                    const p = parSlug.get(slug)!
                    const reelle = noteReelle(slug)
                    const note = plan[slug]
                    const aussi = ouCompte(slug, nom)
                    const ouvreAvec = reelle === undefined ? verrou(slug) : null
                    const xp = reelle !== undefined ? xpDeSlug(slug, catalogue, 0, valides) : xpDeSlug(slug, catalogue, note ?? 100, valides)
                    const coche = note !== undefined && reelle === undefined
                    return (
                      <li
                        key={slug}
                        className={`cv-auto flex flex-col justify-between gap-3 rounded-[8px] border p-4 motion-safe:transition-colors ${
                          coche
                            ? 'surface-v8-active border-white/[0.18] bg-raised'
                            : reelle !== undefined
                              ? 'border-white/[0.04] bg-[#0B0C0F] opacity-55'
                              : 'surface-v8 border-white/[0.06] bg-night hover:border-white/[0.12]'
                        }`}
                      >
                        <label className={`flex flex-1 gap-3 ${reelle !== undefined ? '' : 'cursor-pointer'}`}>
                          <input
                            type="checkbox"
                            aria-label={p.nom}
                            checked={reelle !== undefined || note !== undefined}
                            disabled={reelle !== undefined}
                            onChange={() => basculer(slug)}
                            className={`mt-1 size-4 shrink-0 cursor-pointer rounded-[4px] accent-ember disabled:cursor-default ${focus}`}
                          />
                          <span className="flex min-w-0 flex-col gap-1">
                            <span className="flex items-center gap-2 text-[15px] font-medium text-bone">
                              <span>{p.nom}</span>
                              {coche && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-ember" />}
                            </span>
                            {p.sujet && <span className="line-clamp-1 text-[12.5px] leading-snug text-mist md:line-clamp-2">{p.sujet}</span>}
                            {(ouvreAvec || aussi.length > 0) && (
                              <span className="flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
                                {ouvreAvec && <span className="text-mist/85">{`verrouillé, s’ouvre avec ${ouvreAvec}`}</span>}
                                {aussi.length > 0 && <span className="text-ember">{`compte aussi en ${liste.format(aussi)}`}</span>}
                              </span>
                            )}
                          </span>
                        </label>
                        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[12.5px]">
                          <span className="font-mono text-mist tabular-nums">
                            {p.jours ? `${p.jours}\u00a0j` : '—'} · <span className="text-bone">{milliers.format(xp)}{'\u00a0'}XP</span>
                          </span>
                          {reelle !== undefined ? (
                            <span className="font-mono text-[12px] text-mist tabular-nums">validé à {reelle}</span>
                          ) : (
                            note !== undefined && (
                              <div role="radiogroup" aria-label={`Note de ${p.nom}`} className="flex gap-0.5 rounded-[6px] border border-white/[0.08] bg-ink p-0.5">
                                {NOTES.map((n, idx) => (
                                  <button
                                    key={n}
                                    type="button"
                                    role="radio"
                                    tabIndex={note === n ? 0 : -1}
                                    aria-checked={note === n}
                                    onClick={() => modifierPlan({ ...plan, [slug]: n })}
                                    onKeyDown={(e) => toucheNote(e, slug, idx)}
                                    className={`min-w-9 cursor-pointer rounded-[4px] px-2 py-0.5 font-mono text-[12px] tabular-nums transition-colors ${focus} ${
                                      note === n ? 'bg-bone font-medium text-ink' : 'text-mist hover:text-bone'
                                    }`}
                                  >
                                    {n}
                                  </button>
                                ))}
                              </div>
                            )
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
        <div className="palette-ombre fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 rounded-[8px] border border-white/[0.1] bg-[#111318] p-3 md:bottom-3 lg:hidden">
          <div className="flex min-w-0 flex-col">
            <span className="text-[10.5px] font-medium tracking-[0.12em] text-mist uppercase">Avec ce plan</span>
            <span className="truncate font-mono text-[13px] text-bone tabular-nums">
              {ev.valide ? `Titre validé · level ${niveau(ev.level)}` : `level ${niveau(avant.level)} → ${niveau(ev.level)}`}
            </span>
          </div>
          {/* Défile sans pousser d'entrée d'historique : « Revenir à l'objectif » revient en arrière d'un cran (Objectif.tsx). */}
          <a
            href="#resultat"
            onClick={(e) => {
              e.preventDefault()
              const cible = document.getElementById('resultat')
              if (!cible) return
              const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
              cible.scrollIntoView?.({ behavior: reduit ? 'auto' : 'smooth' })
              if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1')
              cible.focus({ preventScroll: true })
            }}
            className={`shrink-0 rounded-[8px] bg-bone px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-bone/90 ${focus}`}>
            Voir le résultat
          </a>
        </div>
        <aside id="resultat" className="surface-v8 scroll-mt-6 flex flex-col gap-5 rounded-[10px] border border-white/[0.07] bg-night p-6 lg:sticky lg:top-6 lg:w-92 lg:shrink-0">
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">Si tu valides ce plan</p>
            <p className="font-titre text-[34px] leading-none font-extrabold tracking-[-0.04em] text-bone tabular-nums">
              {niveau(avant.level)}
              {' → '}
              <span className={ev.level > avant.level ? 'text-ember' : 'text-bone'}>{niveau(ev.level)}</span>
            </p>
          </div>
          <p className="border-l-2 border-ember pl-3.5 text-[13.5px] leading-snug text-bone">
            {ev.valide ? 'Titre validé avec ce plan.' : ecart(option.id, rncp, plan)}
          </p>
          <Conditions conditions={ev.conditions} integre />
          <ul className="flex flex-col gap-2.5 border-t border-white/[0.06] pt-4">
            {ev.blocs.map((b) => (
              <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className={b.rempli ? 'font-medium text-bone' : 'text-mist'}>{b.nom}</span>
                <span className="font-mono text-[12px] text-mist tabular-nums">
                  {milliers.format(b.xp)} / {milliers.format(b.xpMin)} · {b.projets.length} / {b.projetsMin}
                  {b.rempli && <span className="text-ember"> · rempli</span>}
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-white/[0.06] pt-4 text-[12px] leading-relaxed text-mist/85">
            Estimation&nbsp;: l’XP suit la note choisie, le level suit la table de l’intra. L’intra reste la référence.
          </p>
          {ev.level >= FIN_DE_TABLE && (
            <p className="text-[12px] leading-relaxed text-mist/85">Au-delà du level 21, la table de l’intra n’est plus publique&nbsp;: estimation prolongée.</p>
          )}
          {aideAussi.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-4">
              <p className="text-[11px] font-medium tracking-[0.12em] text-bone uppercase">Ce plan aide aussi</p>
              <ul className="flex flex-col gap-1.5 text-[13px] text-mist">
                {aideAussi.map(({ o, apres }) => (
                  <li key={o.id}>{`${o.titre} · ${o.nom}\u00A0: ${apres} bloc${apres > 1 ? 's' : ''} sur ${o.blocs.length} rempli${apres > 1 ? 's' : ''}`}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  )
}
