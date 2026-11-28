import { Fragment, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { ProjetListe } from '../../partage/docs'
import type { Projets } from '../../partage/ecrans'
import { ErreurHttp, lireListeDocs, lireProjets } from '../api'
import { useSession } from '../useSession'
import { CLASSEMENT, sections } from './BarreHaute'

// Sans accents ni majuscules : « mini » trouve « Minishell ».
export const normaliser = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// `cherche` : texte en plus du nom sur lequel la recherche porte (le projet d'un concept). Jamais l'action :
// « comp » trouvait toutes les lignes par leur « comprendre ».
type Entree = { groupe: 'PROJETS' | 'CONCEPTS' | 'NAVIGATION'; id: string; nom: string; action?: string; cherche?: string; choisir: () => void }

// Montee seulement quand elle est ouverte : un <dialog> natif (showModal), donc esc, focus et fond inerte gratuits.
export function Palette({ fermer }: { fermer: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  // Lu au premier rendu : autoFocus a deja deplace le focus au moment des effets.
  const avant = useRef(document.activeElement)
  const navigate = useNavigate()
  const { recharger } = useSession()
  const champ = useRef<HTMLInputElement>(null)
  // Lu a l'ouverture : la reponse est en cache serveur, donc aucune requete amont a chaud.
  // null = en lecture, 'echec' = illisible ; la navigation reste utilisable dans les deux cas.
  const [projets, setProjets] = useState<Projets | null | 'echec'>(null)
  // Concepts de Comprendre : un echec de lecture les retire simplement de la recherche.
  const [docs, setDocs] = useState<ProjetListe[]>([])
  useEffect(() => {
    lireListeDocs().then((l) => Array.isArray(l) && setDocs(l), () => {})
  }, [])
  const lire = () => {
    setProjets(null)
    // 401 : la session a expire, l'appli ramene a la Connexion (avec l'avis) ; le reste est un echec de lecture.
    lireProjets().then(setProjets, (e) => (e instanceof ErreurHttp && e.status === 401 ? recharger() : setProjets('echec')))
  }
  // Le bouton « Réessayer » disparait pendant la lecture : le focus revient au champ.
  const reessayer = () => {
    lire()
    champ.current?.focus()
  }
  const [requete, setRequete] = useState('')
  const [choix, setChoix] = useState(0)

  useEffect(() => {
    // La palette se ferme en se demontant : on rend le focus a l'element qui l'avait ouverte.
    // Pas de close() ici : sous StrictMode (dev) le cleanup tourne puis l'effet repart, et
    // l'evenement `close` asynchrone fermerait la palette a peine ouverte. Le demontage retire
    // le <dialog> du DOM, ce qui suffit ; showModal() est garde pour la meme raison.
    if (!dialog.current?.open) dialog.current?.showModal()
    lire()
    return () => {
      if (avant.current instanceof HTMLElement) avant.current.focus()
    }
  }, [])

  const aller = (chemin: string, remplacer = false, state?: { nom?: string; ajouter?: string }) => {
    fermer()
    navigate(chemin, { replace: remplacer, state })
  }
  const entrees: Entree[] = [
    ...(typeof projets === 'object' && projets ? [...projets.enCours, ...projets.inscriptibles, ...projets.ensuite] : []).map((l) => ({
      groupe: 'PROJETS' as const,
      id: `comprendre-${l.projetId}`,
      nom: l.nom,
      action: 'comprendre',
      choisir: () => aller(`/comprendre/${encodeURIComponent(l.slug)}`, false, { nom: l.nom }),
    })),
    // Seulement ce que le simulateur accepte (Objectif.tsx) : un projet du catalogue RNCP pas encore validé.
    ...(typeof projets === 'object' && projets
      ? projets.inscriptibles.filter((l) => projets.rncp.catalogue.some((p) => p.slug === l.slug) && projets.rncp.etudiant.valides[l.slug] === undefined)
      : []
    ).map((l) => ({
      groupe: 'PROJETS' as const,
      id: `ajouter-${l.projetId}`,
      nom: l.nom,
      action: 'ajouter à mon plan',
      // Deja sur /projets : on remplace l'entree plutot que d'en empiler une.
      choisir: () => aller('/projets', location.pathname === '/projets', { ajouter: l.slug }),
    })),
    // Les projets de Comprendre toujours, leurs concepts seulement quand on tape : sinon la liste deborde.
    ...docs.flatMap((d) => [
      { groupe: 'CONCEPTS' as const, id: `docs-${d.projet}`, nom: d.titre, action: 'concepts', choisir: () => aller(`/comprendre/${d.projet}`) },
      ...(requete.trim()
        ? d.concepts
            .filter((c) => c.disponible)
            .map((c) => ({
              groupe: 'CONCEPTS' as const,
              id: `docs-${d.projet}-${c.slug}`,
              nom: c.titre,
              action: d.titre,
              cherche: d.titre,
              choisir: () => aller(`/comprendre/${d.projet}/${c.slug}`),
            }))
        : []),
    ]),
    ...sections.map((s) => ({
      groupe: 'NAVIGATION' as const,
      id: `nav-${s.chemin}`,
      nom: s.nom,
      choisir: () => aller(s.chemin),
    })),
    {
      groupe: 'NAVIGATION' as const,
      id: 'nav-classement',
      nom: 'Classement',
      action: '42ranking.fr ↗',
      choisir: () => {
        fermer()
        window.open(CLASSEMENT, '_blank', 'noopener')
      },
    },
  ]
  const mots = normaliser(requete).split(/\s+/).filter(Boolean)
  const visibles = entrees.filter((e) => {
    const texte = normaliser(`${e.nom} ${e.cherche ?? ''}`)
    return mots.every((m) => texte.includes(m))
  })
  const actif = Math.min(choix, visibles.length - 1)

  const touche = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!visibles.length) return
      const pas = e.key === 'ArrowDown' ? 1 : -1
      const suivant = (actif + pas + visibles.length) % visibles.length
      setChoix(suivant)
      // Au clavier seulement (pas au survol) : la liste suit l'entree choisie.
      document.getElementById(`palette-${visibles[suivant]!.id}`)?.scrollIntoView?.({ block: 'nearest' })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      visibles[actif]?.choisir()
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={fermer}
      onClick={(e) => e.target === e.currentTarget && fermer()}
      onKeyDown={(e) => e.key === 'Escape' && fermer()}
      aria-label="Palette de commandes"
      className="palette-ombre mx-auto mt-[14vh] w-[min(580px,92vw)] overscroll-contain rounded-[10px] border border-white/[0.11] bg-[#111318] p-0 text-bone backdrop:bg-ink/75"
    >
      <div className="flex h-14 items-center border-b border-white/[0.06] px-5">
        <input
          ref={champ}
          name="recherche"
          role="combobox"
          aria-label="Chercher un projet, une page"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls="palette-liste"
          aria-activedescendant={visibles[actif] && `palette-${visibles[actif].id}`}
          autoComplete="off"
          spellCheck={false}
          autoFocus
          value={requete}
          onChange={(e) => {
            setRequete(e.target.value)
            setChoix(0)
          }}
          onKeyDown={touche}
          placeholder="Chercher un projet, une page…"
          className="h-full w-full bg-transparent text-[15px] text-bone outline-none placeholder:text-mist focus-visible:outline-none"
        />
        <span aria-hidden="true" className="shrink-0 font-mono text-[11px] text-mist">
          esc
        </span>
      </div>
      <ul id="palette-liste" role="listbox" className="max-h-80 overflow-y-auto overscroll-contain p-2.5">
        {projets === null && (
          <>
            <Groupe>PROJETS</Groupe>
            <li role="presentation" className="flex flex-col gap-3 px-3 pt-1 pb-3 motion-safe:animate-pulse">
              <div className="h-3 w-50 rounded-[3px] bg-rule" />
              <div className="h-3 w-37.5 rounded-[3px] bg-rule" />
            </li>
          </>
        )}
        {visibles.map((e, i) => (
          <Fragment key={e.id}>
            {visibles[i - 1]?.groupe !== e.groupe && <Groupe>{e.groupe}</Groupe>}
            <li
              id={`palette-${e.id}`}
              role="option"
              aria-selected={i === actif}
              onClick={() => e.choisir()}
              onMouseMove={() => setChoix(i)}
              className={`cv-auto-row flex cursor-pointer items-center justify-between gap-4 rounded-[6px] px-3 py-2.5 text-body transition-colors ${i === actif ? 'bg-[#1A1D24] text-bone' : 'text-[#9A9EA9]'}`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${i === actif ? 'bg-ember' : 'bg-transparent'}`} />
                <span className={`min-w-0 truncate ${i === actif ? 'font-medium text-bone' : ''}`}>{e.nom}</span>
              </span>
              {e.action && <span className={`shrink-0 font-mono text-[11px] ${i === actif ? 'text-mist' : 'text-mist'}`}>{e.action}</span>}
            </li>
          </Fragment>
        ))}
      </ul>
      {/* Hors de la listbox : un bouton n'a pas sa place parmi des options. */}
      {projets === 'echec' && (
        <div className="flex flex-col gap-1 px-5 pb-4">
          <p className="text-[11px] tracking-label text-mist">PROJETS</p>
          <p className="text-[13px] leading-[19px] text-mist">
            Impossible de charger tes projets.{' '}
            <button type="button" onClick={reessayer} className="cursor-pointer rounded-sm text-bone hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember">
              Réessayer
            </button>
          </p>
        </div>
      )}
      <div aria-live="polite">
        {visibles.length === 0 && typeof projets === 'object' && projets !== null && (
          <div className="flex flex-col gap-1.5 px-5 pb-6">
            <p className="text-[15px] break-words text-bone">Rien pour «&nbsp;{requete.trim()}&nbsp;».</p>
            <p className="text-[13px] leading-[19px] text-mist">La recherche porte sur tes projets, les concepts de Comprendre et les pages d’Horizon.</p>
          </div>
        )}
      </div>
      <div aria-hidden="true" className="flex h-9 items-center justify-between border-t border-white/[0.05] px-5 font-mono text-[11px] text-mist">
        <span>↑↓ naviguer · ↵ ouvrir</span>
        <span>⌘K</span>
      </div>
    </dialog>
  )
}

function Groupe({ children }: { children: string }) {
  return (
    <li role="presentation" className="px-3 pt-2.5 pb-1 text-[11px] tracking-label text-mist">
      {children}
    </li>
  )
}
