import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'
import { sections } from '../composants/BarreHaute'
import { DEPOT, IconeGitHub, SectionFonctionnalites } from './ConnexionApercus'

gsap.registerPlugin(useGSAP)

type JetonFond = {
  texte: string
  point?: 'ember' | 'ink'
  variante:
    | 'gras-noir'
    | 'leger-noir'
    | 'gras-ember'
    | 'leger-emeraude'
    | 'gras-emeraude'
    | 'leger-rose'
    | 'gras-rose'
    | 'gras-bleu'
    | 'leger-ardoise'
    | 'pilule-bleue'
    | 'pilule-ember'
}

type PisteFond = {
  sens: 'gauche' | 'droite'
  duree: number
  depart: number
  plan: 'avant' | 'arriere'
  jetons: JetonFond[]
}

const PISTES_FOND: PisteFond[] = [
  {
    sens: 'gauche',
    duree: 48,
    depart: 0.08,
    plan: 'avant',
    jetons: [
      { texte: 'libft', variante: 'gras-ember' },
      { texte: 'fork()', variante: 'leger-noir' },
      { texte: 'pipe()', variante: 'pilule-bleue' },
      { texte: 'dup2', point: 'ember', variante: 'gras-noir' },
      { texte: 'minishell', variante: 'leger-emeraude' },
      { texte: 'mutex', variante: 'gras-noir' },
      { texte: 'malloc', variante: 'leger-rose' },
    ],
  },
  {
    sens: 'droite',
    duree: 38,
    depart: 0.34,
    plan: 'arriere',
    jetons: [
      { texte: 'minishell', variante: 'leger-emeraude' },
      { texte: 'mutex', variante: 'gras-noir' },
      { texte: 'malloc', variante: 'leger-rose' },
      { texte: 'epoll', variante: 'gras-noir' },
      { texte: 'webserv', variante: 'gras-noir' },
      { texte: 'RNCP 7', variante: 'pilule-ember' },
      { texte: 'push_swap', variante: 'leger-noir' },
    ],
  },
  {
    sens: 'gauche',
    duree: 54,
    depart: 0.61,
    plan: 'avant',
    jetons: [
      { texte: 'webserv', variante: 'gras-noir' },
      { texte: 'RNCP 7', variante: 'pilule-ember' },
      { texte: 'push_swap', variante: 'leger-noir' },
      { texte: 'ft_irc', variante: 'gras-bleu' },
      { texte: 'cub3d', variante: 'leger-ardoise' },
      { texte: 'Inception', variante: 'gras-emeraude' },
      { texte: 'EOF', point: 'ink', variante: 'gras-rose' },
    ],
  },
  {
    sens: 'droite',
    duree: 42,
    depart: 0.19,
    plan: 'arriere',
    jetons: [
      { texte: 'cub3d', variante: 'leger-ardoise' },
      { texte: 'Inception', variante: 'gras-emeraude' },
      { texte: 'CPP 00–09', variante: 'leger-noir' },
      { texte: 'EOF', point: 'ink', variante: 'gras-rose' },
      { texte: 'libft', variante: 'gras-ember' },
      { texte: 'fork()', variante: 'leger-noir' },
      { texte: 'pipe()', variante: 'pilule-bleue' },
    ],
  },
  {
    sens: 'gauche',
    duree: 50,
    depart: 0.77,
    plan: 'avant',
    jetons: [
      { texte: 'ft_irc', variante: 'gras-bleu' },
      { texte: 'philosophers', variante: 'leger-noir' },
      { texte: 'dup2', point: 'ember', variante: 'gras-ember' },
      { texte: 'get_next_line', variante: 'leger-emeraude' },
      { texte: 'epoll', variante: 'gras-noir' },
      { texte: 'malloc', variante: 'leger-rose' },
      { texte: 'Inception', variante: 'gras-emeraude' },
    ],
  },
  {
    sens: 'droite',
    duree: 40,
    depart: 0.43,
    plan: 'arriere',
    jetons: [
      { texte: 'Born2beroot', variante: 'leger-noir' },
      { texte: 'EOF', point: 'ink', variante: 'gras-rose' },
      { texte: 'pipex', variante: 'leger-ardoise' },
      { texte: 'mutex', variante: 'gras-noir' },
      { texte: 'RNCP 7', variante: 'pilule-ember' },
      { texte: 'webserv', variante: 'gras-bleu' },
    ],
  },
  {
    sens: 'gauche',
    duree: 56,
    depart: 0.25,
    plan: 'avant',
    jetons: [
      { texte: 'minishell', variante: 'gras-emeraude' },
      { texte: 'push_swap', variante: 'leger-noir' },
      { texte: 'libft', variante: 'gras-ember' },
      { texte: 'CPP 00–09', variante: 'leger-noir' },
      { texte: 'ft_irc', variante: 'gras-bleu' },
      { texte: 'malloc', variante: 'gras-rose' },
    ],
  },
]

const CLASSES_JETON: Record<JetonFond['variante'], string> = {
  'gras-noir': 'font-titre text-[54px] leading-[58px] font-extrabold tracking-[-0.045em] text-[#0C0D12] sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'leger-noir': 'font-titre text-[54px] leading-[58px] font-light tracking-[-0.04em] text-[#0C0D12] sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'gras-ember': 'font-titre text-[54px] leading-[58px] font-extrabold tracking-[-0.045em] text-ember sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'leger-emeraude': 'font-titre text-[54px] leading-[58px] font-light tracking-[-0.04em] text-[#00A878] sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'gras-emeraude': 'font-titre text-[54px] leading-[58px] font-extrabold tracking-[-0.045em] text-[#00A878] sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'leger-rose': 'font-titre text-[54px] leading-[58px] font-light tracking-[-0.04em] text-rose sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'gras-rose': 'font-titre text-[54px] leading-[58px] font-extrabold tracking-[-0.045em] text-rose sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'gras-bleu': 'font-titre text-[54px] leading-[58px] font-extrabold tracking-[-0.045em] text-[#1A5CFF] sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'leger-ardoise': 'font-titre text-[54px] leading-[58px] font-light tracking-[-0.04em] text-[#5F6474] sm:text-[68px] sm:leading-[72px] lg:text-[80px] lg:leading-[82px]',
  'pilule-bleue': 'rounded-2xl bg-[#1A5CFF] px-5 py-2 font-titre text-[34px] leading-[38px] font-extrabold tracking-[-0.04em] text-white sm:text-[44px] sm:leading-[48px] lg:px-6 lg:py-2.5 lg:text-[52px] lg:leading-[56px]',
  'pilule-ember': 'rounded-full bg-ember px-5 py-2 font-titre text-[34px] leading-[38px] font-extrabold tracking-[-0.04em] text-[#0C0D12] sm:text-[44px] sm:leading-[48px] lg:px-6 lg:py-2.5 lg:text-[52px] lg:leading-[56px]',
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

function EmblemeSoleil({ className, contraste }: { className: string; contraste: 'clair' | 'badge' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M6.11 26 A18 18 0 1 1 41.89 26 Z" fill="#0B0C10" />
      <path
        d="M7.42 31 A18 18 0 0 0 40.58 31 Z"
        fill={contraste === 'badge' ? '#0B0C10' : '#FF7A1A'}
        fillOpacity={contraste === 'badge' ? 0.35 : 1}
      />
    </svg>
  )
}

function RangJetons({ jetons, prefixe }: { jetons: JetonFond[]; prefixe: string }) {
  return (
    <div className="flex shrink-0 items-center gap-10 pr-10 sm:gap-12 sm:pr-12 lg:gap-14 lg:pr-14">
      {jetons.map((jeton, i) => (
        <span key={`${prefixe}-${i}`} className={`shrink-0 whitespace-nowrap select-none ${CLASSES_JETON[jeton.variante]}`}>
          {jeton.texte}
          {jeton.point === 'ember' && <span className="text-ember">.</span>}
          {jeton.point === 'ink' && <span className="text-[#0C0D12]">.</span>}
        </span>
      ))}
    </div>
  )
}

// `retour` : chemin ou la session a expire ; absent au premier chargement (pas d'avis).
export function Connexion({ retour = null }: { retour?: string | null }) {
  const racineRef = useRef<HTMLElement>(null)
  const animationsPistesRef = useRef<gsap.core.Tween[]>([])

  // Chemin inconnu : l'appli le ramene a l'accueil.
  const chemin = retour?.split('?')[0]
  // Prefixe de chemin : /comprendre/minishell retombe sur Comprendre. « / » les prefixerait tous : exclu.
  const page =
    chemin === undefined
      ? null
      : (sections.find((s) => s.chemin !== '/' && (chemin === s.chemin || chemin.startsWith(`${s.chemin}/`)))?.nom ?? 'Accueil')

  const { contextSafe } = useGSAP(
    () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
      gsap.registerPlugin(ScrollTrigger)

      const mm = gsap.matchMedia()
      mm.add(
        {
          anime: '(prefers-reduced-motion: no-preference)',
          reduit: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          if (context.conditions?.reduit) return

          // 1. Defilement infini des 7 rangees en arriere-plan (compositor-only xPercent)
          const pistes = gsap.utils.toArray<HTMLElement>('.connexion-piste', racineRef.current)
          const tweens: gsap.core.Tween[] = []

          pistes.forEach((piste, index) => {
            const config = PISTES_FOND[index]
            if (!config) return
            const departX = config.sens === 'gauche' ? 0 : -50
            const finX = config.sens === 'gauche' ? -50 : 0
            const tween = gsap.fromTo(
              piste,
              { xPercent: departX },
              {
                xPercent: finX,
                duration: config.duree,
                ease: 'none',
                repeat: -1,
              },
            )
            tween.progress(config.depart)
            tweens.push(tween)
          })
          animationsPistesRef.current = tweens

          // 2. Entree choregraphiee du hero via timeline GSAP
          const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
          tl.from('[data-anim="barre"]', { y: -10, autoAlpha: 0, duration: 0.45, clearProps: 'transform,opacity,visibility' }, 0)
            .from(
              '[data-anim="titre"]',
              { y: 20, autoAlpha: 0, duration: 0.65, stagger: 0.08, clearProps: 'transform,opacity,visibility' },
              0.08,
            )
            .from(
              '[data-anim="badge"]',
              { scale: 0.84, rotation: -6, duration: 0.55, ease: 'back.out(1.7)', clearProps: 'transform' },
              '<0.1',
            )
            .from(
              '[data-anim="texte"]',
              { y: 14, autoAlpha: 0, duration: 0.55, stagger: 0.08, clearProps: 'transform,opacity,visibility' },
              '<0.14',
            )
            .from(
              '[data-anim="fenetre"]',
              { y: 38, autoAlpha: 0, duration: 0.72, clearProps: 'transform,opacity,visibility' },
              '<0.12',
            )
            .from(
              '[data-anim="jauge"]',
              { scaleX: 0, transformOrigin: 'left center', duration: 0.7, ease: 'power2.out', clearProps: 'transform' },
              '-=0.35',
            )
            .from(
              '[data-anim="ligne-rncp"]',
              { y: 10, autoAlpha: 0, duration: 0.4, stagger: 0.06, clearProps: 'transform,opacity,visibility' },
              '<0.1',
            )

          // 3. Révélations au défilement des sections produit (GPU transform + opacity, clearProps propre).
          // Opacité seule, jamais visibility : un bloc pas encore révélé reste lisible par les lecteurs
          // d'écran et atteignable au clavier ; s'il reçoit le focus, il s'affiche tout de suite.
          gsap.utils.toArray<HTMLElement>('[data-reveal]', racineRef.current).forEach((el) => {
            const revelation = gsap.from(el, {
              y: 22,
              opacity: 0,
              duration: 0.6,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                once: true,
              },
            })
            el.addEventListener('focusin', () => revelation.progress(1), { once: true })
          })

          // Pause propre si l'onglet passe en arriere-plan
          const surVisibilite = () => {
            for (const tween of tweens) {
              if (document.hidden) tween.pause()
              else tween.resume()
            }
          }
          document.addEventListener('visibilitychange', surVisibilite)

          return () => {
            document.removeEventListener('visibilitychange', surVisibilite)
            animationsPistesRef.current = []
          }
        },
        racineRef,
      )

      return () => mm.revert()
    },
    { scope: racineRef },
  )

  const surEntreeCta = contextSafe(() => {
    if (animationsPistesRef.current.length === 0) return
    gsap.to(animationsPistesRef.current, { timeScale: 0.3, duration: 0.5, ease: 'power2.out', overwrite: 'auto' })
  })

  const surSortieCta = contextSafe(() => {
    if (animationsPistesRef.current.length === 0) return
    gsap.to(animationsPistesRef.current, { timeScale: 1, duration: 0.6, ease: 'power2.out', overwrite: 'auto' })
  })

  return (
    <main ref={racineRef} id="contenu-principal" className="flex flex-col bg-ink">
      <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#F7F6F2] text-[#0B0C10]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex flex-col justify-between overflow-hidden pt-16 pb-6"
        >
          {PISTES_FOND.map((piste, index) => (
            <div
              key={index}
              className={piste.plan === 'avant' ? 'overflow-hidden opacity-[0.14]' : 'overflow-hidden opacity-[0.085] blur-[0.8px]'}
            >
              <div className="connexion-piste flex w-max items-center">
                <RangJetons jetons={piste.jetons} prefixe={`a-${index}`} />
                <RangJetons jetons={piste.jetons} prefixe={`b-${index}`} />
              </div>
            </div>
          ))}
        </div>

        <div aria-hidden="true" className="connexion-voile pointer-events-none absolute inset-x-0 top-0 z-1 h-[580px]" />

        <header
          data-anim="barre"
          className="relative z-2 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 pt-6 sm:px-10 lg:px-14"
        >
          <span className="inline-flex items-center gap-2.5">
            <EmblemeSoleil className="size-5" contraste="clair" />
            <span translate="no" className="font-titre text-[17px] leading-5 font-extrabold tracking-[-0.035em] text-[#0B0C10]">
              horizon<span className="text-ember">.</span>
            </span>
          </span>

          <nav aria-label="Informations" className="flex items-center gap-6 text-[13px] font-medium">
            <a href="#ateliers" className={`hidden rounded-sm text-[#4B4F5C] hover:text-[#0B0C10] md:inline ${focus}`}>
              Ateliers
            </a>
            <a href="#cluster" className={`hidden rounded-sm text-[#4B4F5C] hover:text-[#0B0C10] md:inline ${focus}`}>
              Cluster
            </a>
            <a href="#rncp" className={`hidden rounded-sm text-[#4B4F5C] hover:text-[#0B0C10] md:inline ${focus}`}>
              RNCP
            </a>
            <a
              href={DEPOT}
              target="_blank"
              rel="noopener noreferrer"
              className={`hidden items-center gap-1.5 rounded-sm text-[#4B4F5C] hover:text-[#0B0C10] md:inline-flex ${focus}`}
            >
              <IconeGitHub className="size-3.5" />
              GitHub
            </a>
            <a href="/confidentialite" className={`rounded-sm text-[#0B0C10] hover:underline ${focus}`}>
              Confidentialité
            </a>
          </nav>
        </header>

        <section className="relative z-2 mx-auto flex w-full max-w-[1040px] shrink-0 flex-col items-center gap-5 px-6 pt-8 pb-7 text-center sm:pt-10 lg:pt-8 lg:pb-8">
          {page !== null && (
            <div
              role="status"
              className="flex max-w-md items-start gap-3 rounded-xl border border-[#DFDCD2] bg-white/95 px-4 py-3 text-left shadow-sm"
            >
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-ember" />
              <div className="flex flex-col gap-0.5">
                <p className="text-[14px] leading-5 font-semibold text-[#0B0C10]">Ta session a expiré.</p>
                <p className="text-[13px] leading-[19px] text-[#525666]">
                  Elle dure 2&nbsp;h, puis on oublie tout. Reconnecte-toi&nbsp;: tu reviendras sur {page}.
                </p>
              </div>
            </div>
          )}

          <h1 className="flex flex-col items-center gap-1 font-titre text-[38px] leading-[42px] font-extrabold tracking-[-0.045em] text-[#0B0C10] sm:text-[54px] sm:leading-[60px] lg:text-[66px] lg:leading-[72px]">
            <span data-anim="titre" className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-4">
              <span translate="no">horizon</span>{' '}
              <span
                data-anim="badge"
                aria-hidden="true"
                className="connexion-ombre-badge inline-flex h-10 w-13 shrink-0 items-center justify-center rounded-[13px] bg-ember sm:h-12 sm:w-16 sm:rounded-[15px] lg:h-[54px] lg:w-[70px]"
              >
                <EmblemeSoleil className="size-6 sm:size-7 lg:size-8" contraste="badge" />
              </span>{' '}
              <span className="font-medium tracking-[-0.04em]">ton copilote</span>
            </span>{' '}
            <span data-anim="titre">
              pour chaque projet 42<span className="text-ember">.</span>
            </span>
          </h1>

          <p data-anim="texte" className="max-w-[700px] text-[16px] leading-[25px] text-[#4B4F5C] sm:text-[18px] sm:leading-[28px]">
            Des concepts à manipuler pour comprendre tes projets par toi-même, sans corrigé ni&nbsp;IA qui code à ta place,
            progresser en peer-to-peer et planifier ton RNCP&nbsp;6&nbsp;&amp;&nbsp;7.
          </p>

          <div data-anim="texte" className="flex flex-col items-center gap-3 pt-1">
            <a
              href={retour === null ? '/login' : `/login?next=${encodeURIComponent(retour)}`}
              onMouseEnter={surEntreeCta}
              onMouseLeave={surSortieCta}
              onFocus={surEntreeCta}
              onBlur={surSortieCta}
              className={`connexion-ombre-cta group inline-flex h-[54px] items-center justify-center gap-3 rounded-full bg-[#0B0C10] px-8 font-titre text-[15px] font-bold tracking-[-0.015em] text-[#FAF9F6] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#151822] active:translate-y-0 ${focus}`}
            >
              <span>Continuer avec 42</span>
              <span aria-hidden="true" className="text-[16px] text-ember transition-transform duration-200 group-hover:translate-x-0.5">
                →
              </span>
            </a>
            <p className="text-[12px] font-medium text-[#787C8A]">
              Connexion avec ton compte Intra v2 · code open source
            </p>
          </div>
        </section>

        <section
          aria-hidden="true"
          className="relative z-2 mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 flex-col justify-end px-4 sm:px-10 lg:px-[110px]"
        >
          <div
            data-anim="fenetre"
            className="connexion-ombre-fenetre flex max-h-full w-full flex-col overflow-hidden rounded-t-[12px] border border-b-0 border-white/[0.08] bg-ink text-bone"
          >
            <div className="flex h-11 shrink-0 items-center gap-5 border-b border-white/[0.06] bg-ink px-5 sm:px-6">
              <span className="inline-flex items-center gap-2">
                <svg viewBox="0 0 48 48" className="size-4 text-bone">
                  <path d="M6.11 26 A18 18 0 1 1 41.89 26 Z" fill="currentColor" />
                  <path d="M7.42 31 A18 18 0 0 0 40.58 31 Z" fill="#FF7A1A" />
                </svg>
                <span translate="no" className="font-titre text-[13px] font-extrabold tracking-[-0.04em] text-bone lowercase">
                  horizon<span className="text-ember">.</span>
                </span>
              </span>

              <div className="flex items-center gap-4 text-[11.5px] sm:gap-5">
                <span className="font-medium text-bone">Accueil</span>
                <span className="text-mist">Comprendre</span>
                <span className="hidden text-mist sm:inline">Objectif RNCP</span>
                <span className="hidden text-mist md:inline">Progression</span>
                <span className="hidden text-mist md:inline">Cluster</span>
              </div>

              <div className="ml-auto hidden h-7 w-48 items-center justify-between rounded-[6px] border border-white/[0.07] bg-night px-2.5 text-[11px] text-[#5C606D] lg:flex">
                <span>Rechercher…</span>
                <span className="font-mono text-[10px] text-mist">⌘&nbsp;K</span>
              </div>

              <div className="ml-auto flex items-center gap-3 lg:ml-0">
                <span className="hidden text-[11px] text-mist sm:inline">Déconnexion</span>
                <span className="flex size-6 items-center justify-center rounded-full border border-white/10 bg-raised font-titre text-[10px] font-bold text-bone uppercase">
                  l
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3.5 p-4 sm:p-6">
              <div className="flex items-center gap-2.5 rounded-[6px] border border-white/[0.06] bg-night px-3.5 py-2 text-[12px]">
                <span className="size-1.5 shrink-0 rounded-full bg-ember" />
                <span className="truncate font-medium text-bone">Tu corriges Camille sur minishell</span>
                <span className="hidden truncate text-mist sm:inline">14:00 · Cluster f2</span>
                <span className="ml-auto hidden shrink-0 text-[11px] text-[#9A9EA9] md:inline">Ouvrir dans l’intra ↗</span>
              </div>

              <div className="grid gap-3.5 lg:grid-cols-12">
                <div className="surface-v8 flex flex-col justify-between gap-5 rounded-[10px] border border-white/[0.07] bg-night p-5 sm:p-6 lg:col-span-8">
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-medium tracking-[0.12em] text-mist uppercase">TU BOSSES SUR</span>
                      <span className="font-mono text-[11px] text-mist tabular-nums">3 concepts sur 8 compris</span>
                    </div>

                    <p className="font-titre text-[32px] leading-[34px] font-extrabold tracking-[-0.045em] text-bone lowercase sm:text-[40px] sm:leading-[42px]">
                      minishell<span className="text-ember">.</span>
                    </p>

                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div data-anim="jauge" className="h-full w-2/5 rounded-full bg-ember" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-4">
                    <span className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-bone px-4 font-titre text-[12.5px] font-bold tracking-[-0.015em] text-ink">
                      Reprendre&nbsp;: File descriptors et pipes →
                    </span>
                    <span className="text-[12px] text-mist">Tous les concepts</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3.5 lg:col-span-4">
                  <div
                    data-anim="ligne-rncp"
                    className="surface-v8 flex items-end justify-between gap-3 rounded-[10px] border border-white/[0.07] bg-night p-4"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-medium tracking-[0.12em] text-mist uppercase">BLACKHOLE</span>
                      <span className="font-titre text-[22px] leading-6 font-extrabold tracking-[-0.03em] text-bone">
                        Dans 46 jours
                      </span>
                      <span className="text-[11.5px] text-mist">14 janv. 2027</span>
                    </div>
                    <svg viewBox="0 0 64 28" className="h-6 w-14 shrink-0">
                      <line x1="2" y1="22" x2="62" y2="22" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                      <path d="M18 22 A14 14 0 0 1 46 22 Z" fill="#F4F2EC" />
                    </svg>
                  </div>

                  <div
                    data-anim="ligne-rncp"
                    className="surface-v8 flex flex-col gap-2.5 rounded-[10px] border border-white/[0.07] bg-night p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium tracking-[0.12em] text-mist uppercase">TON OBJECTIF</span>
                      <span className="font-mono text-[11px] text-mist tabular-nums">
                        17.42 → <span className="text-ember">21.08</span>
                      </span>
                    </div>
                    <span className="font-display text-[15px] font-semibold tracking-[-0.015em] text-bone">
                      RNCP 7 · Systèmes et réseaux
                    </span>
                    <div className="flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div className="h-full w-4/5 bg-bone" />
                      <div className="h-full w-1/5 bg-ember" />
                    </div>
                    <span className="text-[11.5px] text-mist">Voir le plan →</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <SectionFonctionnalites lienConnexion={retour === null ? '/login' : `/login?next=${encodeURIComponent(retour)}`} />
    </main>
  )
}
