import type { Projets } from '../../partage/ecrans'
import type { ProjetCatalogue } from '../../partage/rncp/types'
import { PREDECESSEURS, SUITE, TRONC_COMMUN, type OptionRncp } from '../../partage/rncp/regles'
import { Ligne } from '../composants/FileDeProjets'

// Embranchements « l'un ou l'autre » du tronc commun, sans effet sur les options.
const EMBRANCHEMENTS = [['cub3d', 'minirt'], ['webserv', 'ft_irc']]

// Ou compte `slug` pour l'option : « Suite » et/ou les blocs (nom abrege).
function ouCompte(option: OptionRncp, slug: string): string[] {
  return [
    ...(SUITE.includes(slug) ? ['Suite'] : []),
    ...option.blocs.filter((b) => b.projets.includes(slug)).map((b) => b.nom.replace('administration', 'admin.')),
  ]
}

const puce = 'w-fit rounded-[4px] border px-2 py-0.5 text-[12px]'

export function TroncCommun({ file, option, catalogue }: { file: Pick<Projets, 'enCours' | 'inscriptibles' | 'ensuite'>; option: OptionRncp; catalogue: ProjetCatalogue[] }) {
  const enCours = new Set(file.enCours.map((l) => l.projetId))
  const lignes = [...file.enCours, ...file.inscriptibles, ...file.ensuite].filter((l) => TRONC_COMMUN.includes(l.slug))
  if (lignes.length === 0) return null
  const slugs = new Set(lignes.map((l) => l.slug))
  const plus = (l: (typeof lignes)[number]) => {
    const jours = catalogue.find((c) => c.slug === l.slug)?.jours
    const duree = enCours.has(l.projetId) ? 'en cours' : jours ? `${jours}\u00A0j` : null
    const ouvre = Object.entries(PREDECESSEURS)
      .filter(([, pre]) => pre.includes(l.slug))
      .map(([x]) => [x, ouCompte(option, x)] as const)
      .filter(([, ou]) => ou.length > 0)
    const sansEffet = ouvre.length === 0 && EMBRANCHEMENTS.some((e) => e.includes(l.slug) && e.every((s) => slugs.has(s)))
    return (
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {duree && <p className="font-mono text-[12px] text-mist">{duree}</p>}
        {ouvre.map(([x, ou]) => (
          <p key={x} className={`${puce} border-ember/40 bg-ember/[0.06] text-ember`}>
            {`Ouvre ${catalogue.find((c) => c.slug === x)?.nom ?? x}\u00A0: ${ou.join(' et ')}`}
          </p>
        ))}
        {sansEffet && <p className={`${puce} border-white/[0.07] bg-raised text-mist`}>Sans effet sur cette option</p>}
      </div>
    )
  }
  return (
    <section className="flex flex-col">
      <h2 className="pb-3 text-[11px] font-medium tracking-[0.12em] text-mist uppercase">D’abord, finir le tronc commun</h2>
      <div className="flex flex-col border-b border-white/[0.06]">
        {lignes.map((l) => (
          <Ligne key={l.projetId} l={l} Tete={() => null} Plus={plus(l)} />
        ))}
      </div>
    </section>
  )
}
