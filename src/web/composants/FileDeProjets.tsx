import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { PROJETS_DOCS, sansPrefixeIntra } from '../../partage/docs'
import type { LigneProjet, Projets } from '../../partage/ecrans'

type File = Pick<Projets, 'enCours' | 'inscriptibles' | 'ensuite'>
type Tete = (p: { l: LigneProjet }) => ReactNode

// Au-dela, la file d'inscription se replie : cinq lignes, le reste compte.
const VISIBLES = 5
const milliers = new Intl.NumberFormat('fr-FR')
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })

export function FileDeProjets({ file }: { file: File }) {
  return (
    <div className="flex flex-col gap-8">
      {file.enCours.length > 0 && (
        <Groupe titre="En cours">
          {file.enCours.map((l) => (
            <Ligne key={l.projetId} l={l} Tete={() => null} />
          ))}
        </Groupe>
      )}
      {file.inscriptibles.length === 0 ? (
        <Groupe titre="Inscriptible maintenant">
          <RienAInscrire premier={file.enCours[0]} />
        </Groupe>
      ) : (
        <Inscriptibles lignes={file.inscriptibles} />
      )}
      {file.ensuite.length > 0 && (
        <Groupe titre="Ensuite">
          {file.ensuite.map((l) => (
            <Ligne key={l.projetId} l={l} Tete={Cadenas} />
          ))}
        </Groupe>
      )}
    </div>
  )
}

export function TitreGroupe({ children }: { children: ReactNode }) {
  return <h2 className="pb-3 text-[11px] font-medium tracking-[0.12em] text-mist uppercase">{children}</h2>
}

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col">
      <TitreGroupe>{titre}</TitreGroupe>
      <div className="flex flex-col border-b border-white/[0.06]">{children}</div>
    </section>
  )
}

function RienAInscrire({ premier }: { premier: LigneProjet | undefined }) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-white/[0.06] py-3.5">
      <p className="text-[15px] font-medium text-bone">Rien à inscrire pour le moment.</p>
      {premier && (
        <p className="max-w-140 text-[13.5px] leading-[21px] text-mist">
          {`Tout ce qui est ouvert est déjà en cours.${premier.debloque.length > 0 ? ` Valider ${premier.nom} ouvrira ${liste.format(premier.debloque)}.` : ''}`}
        </p>
      )}
    </div>
  )
}

// Repliee par defaut au-dela de cinq lignes.
function Inscriptibles({ lignes }: { lignes: LigneProjet[] }) {
  const [ouvert, setOuvert] = useState(false)
  const caches = lignes.slice(VISIBLES)
  // Les projets sans XP ne bornent pas la fourchette ; sans XP du tout, pas de fourchette.
  const xp = caches.map((l) => l.xp).filter((x) => x > 0)
  const fourchette = xp.length > 0 ? `de ${milliers.format(Math.max(...xp))} à ${milliers.format(Math.min(...xp))}\u00A0XP` : ''
  const bouton =
    'flex h-12 cursor-pointer items-center justify-between gap-4 border-t border-white/[0.06] px-1 text-left transition-colors hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ember'
  return (
    <Groupe titre={`Inscriptible maintenant · ${lignes.length}`}>
      {(ouvert ? lignes : lignes.slice(0, VISIBLES)).map((l) => (
        <Ligne key={l.projetId} l={l} Tete={() => null} />
      ))}
      {caches.length > 0 &&
        (ouvert ? (
          <button type="button" aria-expanded="true" onClick={() => setOuvert(false)} className={`${bouton} text-[13.5px] text-bone`}>
            Replier
          </button>
        ) : (
          <button type="button" aria-expanded="false" onClick={() => setOuvert(true)} className={bouton}>
            <span className="text-[13.5px] text-bone">Voir les {caches.length} autres</span>
            <span className="font-mono text-[12px] text-mist">{fourchette}</span>
          </button>
        ))}
    </Groupe>
  )
}

// Nom et detail sur une ligne, coupes ; colonnes fixes « seul/équipe » et XP pour que les lignes s'alignent.
export function Ligne({ l, Tete, Plus }: { l: LigneProjet; Tete: Tete; Plus?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-4 border-t border-white/[0.06] py-3">
      <Tete l={l} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-[15px] font-medium text-bone">{l.nom}</p>
        <p className="truncate text-[13px] text-mist">
          <span>{l.detail}</span>
          {l.repousseHorizon && (
            <>
              {' · '}
              <span className="text-ember">repousse l'horizon</span>
            </>
          )}
          {l.debloque.length > 0 && (
            <>
              {' · '}
              <span>débloque&nbsp;: {l.debloque.join(', ')}</span>
            </>
          )}
        </p>
        {Plus}
        {(PROJETS_DOCS as readonly string[]).includes(sansPrefixeIntra(l.slug)) && (
          <Link
            to={`/comprendre/${sansPrefixeIntra(l.slug)}`}
            className="mt-0.5 w-fit text-[12.5px] text-bone/90 underline-offset-4 hover:text-ember hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bone"
          >
            Comprendre
          </Link>
        )}
      </div>
      <p className="hidden w-16 shrink-0 text-[12.5px] text-mist md:block">{l.equipe === 'seul' ? 'seul' : l.equipe === 'equipe' ? 'équipe' : '—'}</p>
      <p className="w-20 shrink-0 text-right font-mono text-[12.5px] whitespace-nowrap text-bone tabular-nums">
        {l.xp === 0 ? '—' : `+${milliers.format(l.xp)}\u00a0XP`}
      </p>
    </div>
  )
}

function Cadenas() {
  return (
    <svg viewBox="0 0 16 16" role="img" aria-label="Verrouillé" className="size-4 shrink-0 text-mist">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
