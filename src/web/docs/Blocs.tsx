import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Bloc, Etape, Prediction } from '../../partage/docs'
import { ATELIERS } from './ateliers'
import { colorer } from './colorer'
import { Texte } from './Texte'

const Icone = ({ children, className = 'size-4' }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{children}</svg>
)
const ICONES = {
  terminal: <><path d="m4 17 6-6-6-6" /><path d="M12 19h8" /></>,
  copier: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>,
  note: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></>,
  astuce: <><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3Z" /></>,
  attention: <><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4" /><path d="M12 17h.01" /></>,
  entree: <><path d="M20 5v7a3 3 0 0 1-3 3H5" /><path d="m9 11-4 4 4 4" /></>,
}

const TEINTE = {
  note: { cadre: 'border-mist/30 bg-mist/10', icone: 'text-mist' },
  astuce: { cadre: 'border-ember/30 bg-ember/10', icone: 'text-ember' },
  attention: { cadre: 'border-rose/30 bg-rose/10', icone: 'text-rose' },
}
const COULEUR_SEGMENT = { texte: '', flag: 'text-mist', var: 'text-ember', op: 'text-rose' }

const bouton = 'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-rule bg-night px-3 text-label text-bone motion-safe:transition-colors hover:border-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:cursor-default disabled:text-mist disabled:hover:border-rule'

function Cadre({ barre, children }: { barre: ReactNode; children: ReactNode }) {
  return (
    <div className="my-5 overflow-hidden rounded-md border border-rule bg-ink">
      <div className="flex h-[38px] items-center gap-2 border-b border-rule bg-night px-3 text-label text-mist">{barre}</div>
      {children}
    </div>
  )
}

function BlocCommande({ terminal, commande }: { terminal: string; commande: string }) {
  const [copie, setCopie] = useState(false)
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(minuteur.current), [])
  const copier = () => {
    void navigator.clipboard?.writeText(commande)
    setCopie(true)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => setCopie(false), 1400)
  }
  return (
    <Cadre barre={<>
      <Icone>{ICONES.terminal}</Icone>
      <span>{terminal}</span>
      <button type="button" onClick={copier} className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember">
        <Icone>{ICONES.copier}</Icone>{copie ? 'Copié' : 'Copier'}
      </button>
      <span aria-live="polite" className="sr-only">{copie ? 'Commande copiée' : ''}</span>
    </>}>
      <pre translate="no" className="m-0 overflow-auto px-4 py-3.5 font-mono text-[13.5px] leading-[1.65] text-bone">
        <span className="select-none text-mist/60">$ </span>
        {colorer(commande).map((s, i) => <span key={i} className={COULEUR_SEGMENT[s.genre]}>{s.texte}</span>)}
      </pre>
    </Cadre>
  )
}

function Sortie({ sortie, surligner }: { sortie: string; surligner: string[] }) {
  const motifs = surligner.filter(Boolean).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const morceaux = motifs.length ? sortie.split(new RegExp(`(${motifs.join('|')})`)) : [sortie]
  return (
    <Cadre barre={<span>Sortie typique</span>}>
      <pre translate="no" className="m-0 overflow-auto px-4 py-3.5 font-mono text-[12.5px] leading-[1.65] text-mist">
        {morceaux.map((m, i) => (i % 2 ? <span key={i} className="text-ember">{m}</span> : m))}
      </pre>
    </Cadre>
  )
}

function BlocPrediction({ prediction, surRevele }: { prediction: Prediction; surRevele?: (id: string) => void }) {
  const [saisie, setSaisie] = useState('')
  const [revele, setRevele] = useState(false)
  const reveler = () => {
    if (revele) return
    setRevele(true)
    surRevele?.(prediction.id)
  }
  return (
    <div>
      <BlocCommande terminal={prediction.terminal} commande={prediction.commande} />
      {/* En mobile, le champ est trop etroit pour sa consigne : on l'affiche en entier au-dessus. */}
      <p aria-hidden="true" className="mt-3 text-[13px] leading-5 text-mist sm:hidden">{prediction.placeholder}</p>
      <div className="my-3 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-sm border border-rule bg-night px-3 focus-within:border-ember">
          <input
            name={`prediction-${prediction.id}`}
            autoComplete="off"
            spellCheck={false}
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && reveler()}
            placeholder={prediction.placeholder}
            aria-label={prediction.placeholder}
            className="min-w-0 flex-1 bg-transparent text-body text-bone outline-none placeholder:text-transparent sm:placeholder:text-mist"
          />
          <Icone className="size-3.5 shrink-0 text-mist">{ICONES.entree}</Icone>
        </label>
        <button type="button" onClick={reveler} disabled={revele} className={bouton}>{revele ? 'Réponse affichée' : "J'ai testé"}</button>
      </div>
      <div aria-live="polite">
        {revele && (
          <div>
            {saisie.trim() !== '' && <p className="mb-2 text-body text-mist">{`Ta prédiction\u00A0: «\u00A0${saisie.trim()}\u00A0»`}</p>}
            {prediction.sortie !== null && <Sortie sortie={prediction.sortie} surligner={prediction.surligner} />}
            <p className="text-body leading-relaxed text-mist"><Texte texte={prediction.explication} /></p>
          </div>
        )}
      </div>
    </div>
  )
}

function BlocEtapes({ etapes, surRevele }: { etapes: Etape[]; surRevele?: (id: string) => void }) {
  const [faites, setFaites] = useState<ReadonlySet<string>>(new Set())
  return (
    <ol className="my-5 list-none p-0">
      {etapes.map((e, i) => {
        const fait = e.prediction ? faites.has(e.prediction.id) : false
        return (
          <li key={i} data-fait={fait} className="relative pb-6 pl-11 last:pb-0">
            {i < etapes.length - 1 && <span aria-hidden="true" className="absolute bottom-1 left-3.5 top-8 w-px bg-rule" />}
            <span aria-hidden="true" className={`absolute left-0 top-0 grid size-7 place-items-center rounded-full border text-label tabular-nums ${fait ? 'border-ember bg-ember text-ink' : 'border-rule bg-night text-bone'}`}>{i + 1}</span>
            <h3 className="mb-1.5 mt-1 text-body font-semibold text-bone">{e.titre}</h3>
            <p className="m-0 text-body leading-relaxed text-mist"><Texte texte={e.texte} /></p>
            {e.prediction
              ? <BlocPrediction prediction={e.prediction} surRevele={(id) => { setFaites((s) => new Set(s).add(id)); surRevele?.(id) }} />
              : e.commande && <BlocCommande terminal={e.commande.terminal} commande={e.commande.commande} />}
          </li>
        )
      })}
    </ol>
  )
}

function Encadre({ ton, texte }: { ton: 'note' | 'astuce' | 'attention'; texte: string }) {
  const t = TEINTE[ton]
  return (
    <div className={`my-5 flex gap-3 rounded-md border px-4 py-3.5 text-body leading-relaxed text-mist ${t.cadre}`}>
      <Icone className={`mt-0.5 size-[18px] shrink-0 ${t.icone}`}>{ICONES[ton]}</Icone>
      <div><Texte texte={texte} /></div>
    </div>
  )
}

export function BlocDoc({ bloc, surRevele }: { bloc: Bloc; surRevele?: (id: string) => void }) {
  switch (bloc.type) {
    case 'titre': return <h2 id={bloc.id} className="mb-3 mt-9 scroll-mt-8 font-display text-heading text-balance text-bone">{bloc.texte}</h2>
    case 'texte': return <p className="my-4 text-body leading-relaxed text-mist"><Texte texte={bloc.texte} /></p>
    case 'encadre': return <Encadre ton={bloc.ton} texte={bloc.texte} />
    case 'commande': return <BlocCommande terminal={bloc.terminal} commande={bloc.commande} />
    case 'prediction': return <BlocPrediction prediction={bloc} surRevele={surRevele} />
    case 'etapes': return <BlocEtapes etapes={bloc.etapes} surRevele={surRevele} />
    case 'atelier': { const Atelier = ATELIERS[bloc.atelier]; return <Atelier /> }
  }
}
