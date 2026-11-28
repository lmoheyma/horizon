import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { APRES_FORK, COMME_IL_FAUT, issue } from './pipes'
import type { Bouts } from './pipes'
import { Texte } from '../Texte'

const DUREE = 1100
const DECALAGE = 90
const PRESETS = { fork: { libelle: 'Juste après fork()', bouts: APRES_FORK }, bon: { libelle: 'Comme il faut', bouts: COMME_IL_FAUT } }
type Preset = keyof typeof PRESETS

// Geometrie de la scene 640 × 330 : en-tete de carte 44 px, lignes de 36 px, fd 3 a y = 170, fd 4 a y = 206.
const FILS: Record<keyof Bouts, string> = {
  parentEcriture: 'M220 206 C 252 206, 246 297, 250 297',
  parentLecture: 'M220 170 C 330 170, 400 220, 390 297',
  childEcriture: 'M420 206 C 310 206, 240 240, 250 297',
  childLecture: 'M420 170 C 388 170, 394 297, 390 297',
}
const TRAJET = 'M220 206 C 252 206, 246 297, 250 297 L 390 297 C 394 297, 388 170, 420 170'

const NBSP = ' '
const INITIAL = 'Coupe ou rétablis des extrémités avec les interrupteurs, puis fais écrire le parent.'
const EN_VOL = 'Les octets traversent le pipe…'
const FUITE = `Le parent gardait aussi un read end inutile. C'est un fd leak${NBSP}: \`valgrind --track-fds=yes\` le signale.`
const VERDICTS = {
  inerte: `Le parent a fermé son write end et le child son read end${NBSP}: rien ne part et personne ne lit.`,
  rien_ne_part: `Le parent a fermé son write end avant d'écrire${NBSP}: rien ne part. Le child reste bloqué en **read()** tant que quelqu'un tient encore un write end.`,
  rien_ne_part_eof: `Le parent a fermé son write end avant d'écrire${NBSP}: le child reçoit EOF tout de suite et ne lit rien.`,
  sigpipe: `Plus aucun read end n'est ouvert. Au premier **write()**, le kernel envoie **SIGPIPE** au parent, qui meurt${NBSP}; le shell affichera l'exit status 141 (128 + 13).`,
  personne_ne_lit: `Le child a fermé son read end${NBSP}: le message entre dans le pipe, mais personne ne le lira jamais.`,
  bloque: `Le child a lu «${NBSP}{msg}${NBSP}», puis il attend **pour toujours**. Le parent a fait exit, mais le child tient lui-même un write end${NBSP}: pour le kernel, quelqu'un peut encore écrire, donc pas d'EOF.`,
  eof: `Le child a lu «${NBSP}{msg}${NBSP}», puis EOF${NBSP}: plus aucun write end n'est ouvert. Il se termine proprement.`,
}

type Resultat = ReturnType<typeof issue> & { msg: string }

const Icone = ({ children, className }: { children: ReactNode; className: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{children}</svg>
)
const ICONES = {
  flacon: <><path d="M9 3h6" /><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3" /><path d="M7 15h10" /></>,
  info: <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>,
  alerte: <><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>,
  ok: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
  lecture: <path d="M6 4v16l14-8z" />,
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

function Etat({ qui, texte }: { qui: string; texte: string }) {
  const point = texte === 'running' ? 'bg-bone'
    : texte.startsWith('blocked') ? 'bg-rose motion-safe:animate-pulse'
    : texte.startsWith('killed') ? 'bg-rose' : 'bg-mist/50'
  return (
    <span data-etat={qui} className="flex items-center gap-1.5 font-mono text-[11.5px] text-mist">
      <i aria-hidden="true" className={`size-1.5 rounded-full ${point}`} />{texte}
    </span>
  )
}

function Ligne({ fd, nom, ouvert, qui, basculer, bloque }: { fd: number; nom: string; ouvert?: boolean; qui?: string; basculer?: () => void; bloque?: boolean }) {
  const fixe = ouvert === undefined
  return (
    <div className="flex h-9 items-center gap-2.5 border-t border-rule px-3.5 text-body first:border-t-0">
      <span className="w-4 tabular-nums text-mist">{fd}</span>
      <span className={`flex-1 ${fixe ? 'text-mist' : ouvert ? 'text-bone' : 'text-mist/50 line-through'}`}>{nom}</span>
      {!fixe && (
        <button
          type="button" role="switch" aria-checked={ouvert} aria-label={`${nom} du ${qui}`} aria-disabled={bloque || undefined} onClick={bloque ? undefined : basculer}
          className={`relative h-5 w-[34px] shrink-0 cursor-pointer rounded-full motion-safe:transition-colors hover:brightness-110 aria-disabled:cursor-default aria-disabled:opacity-50 ${ouvert ? 'bg-ember/30' : 'bg-rule'} ${focus}`}
        >
          <span aria-hidden="true" className={`absolute left-[3px] top-[3px] size-3.5 rounded-full motion-safe:transition-transform ${ouvert ? 'translate-x-3.5 bg-ember' : 'bg-mist'}`} />
        </button>
      )}
    </div>
  )
}

export function AtelierPipes() {
  const [bouts, setBouts] = useState<Bouts>(APRES_FORK)
  const [preset, setPreset] = useState<Preset | null>('fork')
  const [message, setMessage] = useState('bonjour')
  const [jetons, setJetons] = useState<string[]>([])
  const [recu, setRecu] = useState('')
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const trajet = useRef<SVGPathElement>(null)
  const refsJetons = useRef<(SVGGElement | null)[]>([])
  const cadre = useRef(0)
  const vol = useRef(false)
  useEffect(() => () => cancelAnimationFrame(cadre.current), [])
  const enVol = jetons.length > 0

  const changer = (b: Bouts, p: Preset | null) => {
    if (vol.current) return
    setBouts(b); setPreset(p); setRecu(''); setResultat(null)
  }

  const envoyer = () => {
    if (vol.current) return
    const lettres = [...(message || 'bonjour')].slice(0, 12)
    const r = issue(bouts)
    const fin = () => setResultat({ ...r, msg: lettres.join('') })
    setRecu(''); setResultat(null)
    if (r.issue !== 'bloque' && r.issue !== 'eof') return fin()
    const chemin = trajet.current
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduit || !chemin || typeof chemin.getPointAtLength !== 'function') { setRecu(lettres.join('')); return fin() }
    vol.current = true
    setJetons(lettres)
    const longueur = chemin.getTotalLength()
    let debut: number | undefined
    const image = (now: number) => {
      debut ??= now
      let arrives = 0
      lettres.forEach((_, i) => {
        const k = Math.min(1, Math.max(0, (now - debut! - i * DECALAGE) / DUREE))
        if (k >= 1) arrives++
        const g = refsJetons.current[i]
        if (!g) return
        const p = chemin.getPointAtLength((1 - (1 - k) ** 3) * longueur)
        g.setAttribute('transform', `translate(${p.x} ${p.y})`)
        g.setAttribute('opacity', k > 0 && k < 1 ? '1' : '0')
      })
      setRecu(lettres.slice(0, arrives).join(''))
      if (arrives < lettres.length) { cadre.current = requestAnimationFrame(image); return }
      vol.current = false
      setJetons([])
      fin()
    }
    cadre.current = requestAnimationFrame(image)
  }

  const ligne = (cle: keyof Bouts, fd: number, nom: string, qui: string) => (
    <Ligne fd={fd} nom={nom} qui={qui} ouvert={bouts[cle]} bloque={enVol} basculer={() => changer({ ...bouts, [cle]: !bouts[cle] }, null)} />
  )
  const fixes = [<Ligne key={0} fd={0} nom="stdin" />, <Ligne key={1} fd={1} nom="stdout" />, <Ligne key={2} fd={2} nom="stderr" />]

  const ton = resultat ? (resultat.issue === 'eof' ? 'ok' : 'ko') : 'neutre'
  const verdict = enVol ? EN_VOL : !resultat ? INITIAL
    : resultat.issue === 'rien_ne_part' && resultat.etatChild === 'exit 0' ? VERDICTS.rien_ne_part_eof : VERDICTS[resultat.issue]
  const [avant, apres] = verdict.split('{msg}')

  return (
    <div className="my-6 overflow-hidden rounded-md border border-rule bg-ink">
      <div className="flex min-h-[46px] flex-wrap items-center gap-2.5 border-b border-rule px-3.5 py-2 text-body">
        <Icone className="size-4 text-ember">{ICONES.flacon}</Icone>
        <span className="font-medium text-bone">Atelier</span>
        <span className="text-mist">·</span>
        <span className="text-mist">Qui tient quelle extrémité{NBSP}?</span>
        <div role="group" aria-label="Point de départ" className="ml-auto flex gap-0.5 rounded-sm border border-rule bg-night p-[3px]">
          {(Object.keys(PRESETS) as Preset[]).map((p) => (
            <button
              key={p} type="button" aria-pressed={preset === p} aria-disabled={enVol || undefined} onClick={() => changer(PRESETS[p].bouts, p)}
              className={`h-7 cursor-pointer rounded-sm px-2.5 text-label aria-disabled:cursor-default aria-disabled:opacity-50 ${preset === p ? 'bg-rule text-bone' : 'text-mist hover:text-bone'} ${focus}`}
            >{PRESETS[p].libelle}</button>
          ))}
        </div>
      </div>

      {/* Le schema fait 640 px : en mobile il defile, on le dit. */}
      <p className="mt-4 px-4 text-[12px] text-mist sm:hidden">Fais glisser le schéma pour voir le child →</p>
      <div className="overflow-x-auto px-4">
        <div className="relative mx-auto mb-1.5 mt-5 h-[330px] w-[640px]">
          <div className="absolute left-0 top-0 w-[220px] rounded-md border border-rule bg-night">
            <div className="flex h-11 items-center justify-between border-b border-rule px-3.5">
              <span className="font-display text-[15px] font-semibold text-bone">parent</span>
              <Etat qui="parent" texte={resultat ? resultat.etatParent : 'running'} />
            </div>
            {fixes}
            {ligne('parentLecture', 3, 'read end', 'parent')}
            {ligne('parentEcriture', 4, 'write end', 'parent')}
          </div>
          <div className="absolute right-0 top-0 w-[220px] rounded-md border border-rule bg-night">
            <div className="flex h-11 items-center justify-between border-b border-rule px-3.5">
              <span className="font-display text-[15px] font-semibold text-bone">child</span>
              <Etat qui="child" texte={resultat ? resultat.etatChild : 'running'} />
            </div>
            {fixes}
            {ligne('childLecture', 3, 'read end', 'child')}
            {ligne('childEcriture', 4, 'write end', 'child')}
            <div className="mx-3.5 mb-3.5 flex min-h-[38px] items-center gap-0.5 rounded-sm border border-dashed border-rule px-3 py-2 font-mono text-[13px] text-bone">
              {!recu && !resultat && <span className="font-sans text-mist/60">rien lu pour l'instant</span>}
              <span data-recu="">{recu}</span>
              {resultat?.etatChild === 'blocked in read()' && <span aria-hidden="true" className="ml-px h-[15px] w-[7px] bg-mist motion-safe:animate-pulse" />}
              {resultat && bouts.childLecture && resultat.etatChild === 'exit 0' && <span className="ml-2 rounded-[4px] bg-ember px-1.5 text-[11px] text-ink">EOF</span>}
            </div>
          </div>

          <svg viewBox="0 0 640 330" width="640" height="330" aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
            {(Object.keys(FILS) as (keyof Bouts)[]).map((k) => (
              <g key={k} fill="none" strokeWidth="1.75">
                <path d={FILS[k]} strokeDasharray="3 5" className="stroke-rule" />
                <path d={FILS[k]} className={`stroke-ember motion-safe:transition-opacity motion-safe:duration-300 ${bouts[k] ? '' : 'opacity-0'}`} />
              </g>
            ))}
            <path ref={trajet} d={TRAJET} fill="none" stroke="none" />
            <rect x="250" y="282" width="140" height="30" rx="15" strokeWidth="1.75" className="fill-ember/5 stroke-ember" />
            <text x="320" y="297" textAnchor="middle" dominantBaseline="central" className="fill-ember text-[12px]">pipe</text>
            <text x="250" y="325" textAnchor="middle" className="fill-mist text-[11px]">write</text>
            <text x="390" y="325" textAnchor="middle" className="fill-mist text-[11px]">read</text>
            {jetons.map((ch, i) => (
              <g key={i} data-jeton="" ref={(g) => { refsJetons.current[i] = g }} opacity="0">
                <rect x="-7" y="-9" width="14" height="18" rx="4" className="fill-ember" />
                <text textAnchor="middle" dominantBaseline="central" className="fill-ink font-mono text-[12px]">{ch}</text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-rule p-3.5">
        <label className="flex h-9 w-[160px] items-center rounded-sm border border-rule bg-night px-3 focus-within:border-ember">
          <input
            name="message" autoComplete="off" spellCheck={false}
            value={message} maxLength={12} aria-label="Message à écrire"
            onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && envoyer()}
            className="min-w-0 flex-1 bg-transparent font-mono text-body text-bone outline-none"
          />
        </label>
        <button
          type="button" onClick={envoyer} aria-disabled={enVol || undefined}
          className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-ember px-3 text-label font-medium text-ink hover:bg-ember/90 aria-disabled:cursor-default aria-disabled:bg-rule aria-disabled:text-mist ${focus}`}
        >
          <Icone className="size-3.5">{ICONES.lecture}</Icone>Le parent écrit puis exit
        </button>
        <div data-compteurs="" className="ml-auto flex gap-3.5 text-label tabular-nums text-mist">
          <span>write ends ouverts <b className="font-medium text-bone">{+bouts.parentEcriture + +bouts.childEcriture}</b></span>
          <span>read ends ouverts <b className="font-medium text-bone">{+bouts.parentLecture + +bouts.childLecture}</b></span>
        </div>
      </div>

      <div aria-live="polite" className={`mx-3.5 mb-3.5 flex gap-3 rounded-md border bg-night px-3.5 py-3 text-body leading-relaxed text-mist ${ton === 'ok' ? 'border-ember/30' : ton === 'ko' ? 'border-rose/30' : 'border-rule'}`}>
        <Icone className={`mt-0.5 size-[18px] shrink-0 ${ton === 'ok' ? 'text-ember' : ton === 'ko' ? 'text-rose' : 'text-mist'}`}>{ICONES[ton === 'ok' ? 'ok' : ton === 'ko' ? 'alerte' : 'info']}</Icone>
        <div>
          <Texte texte={avant} />
          {apres !== undefined && <><span className="text-bone">{resultat?.msg}</span><Texte texte={apres} /></>}
          {resultat?.fuite && <span className="mt-1.5 block text-[13.5px]"><Texte texte={FUITE} /></span>}
        </div>
      </div>
    </div>
  )
}
