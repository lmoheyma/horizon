import { useState } from 'react'
import { IllustrationProjet } from '../docs/IllustrationsProjets'
import { milliers, niveau } from '../format'

// Depot public d'Horizon (licence MIT).
export const DEPOT = 'https://github.com/lmoheyma/horizon'

export function IconeGitHub({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

const PREUVES = [
  { chiffre: 'Ateliers', label: 'interactifs par projet', detail: 'concepts visuels, zéro corrigé' },
  { chiffre: 'Docker', label: 'sorties vérifiées', detail: 'aucune commande inventée' },
  { chiffre: '60\u00A0s', label: 'cache mémoire max', detail: 'zéro base de données' },
  { chiffre: 'OAuth v2', label: 'lecture seule', detail: 'ton compte Intra 42' },
] as const

type OngletAtelier = 'minishell' | 'philosophers' | 'webserv'

const ATELIERS: { id: OngletAtelier; nom: string; cercle: string; titre: string; resume: string }[] = [
  {
    id: 'minishell',
    nom: 'minishell',
    cercle: 'Cercle 3',
    titre: 'File descriptors et pipes',
    resume: 'Manipule un pipeline réel et vois immédiatement pourquoi un seul fd laissé ouvert bloque tout.',
  },
  {
    id: 'philosophers',
    nom: 'philosophers',
    cercle: 'Cercle 3',
    titre: 'Mutex et interblocage',
    resume: 'Compare une prise de fourchettes naïve à un ordre asymétrique pour éliminer les deadlocks.',
  },
  {
    id: 'webserv',
    nom: 'webserv',
    cercle: 'Cercle 5',
    titre: 'Boucle poll() non bloquante',
    resume: 'Visualise comment un seul processus multiplexe des dizaines de sockets HTTP sans jamais bloquer.',
  },
]

type ZoneDemo = 'f1' | 'f2' | 'f4' | 'f6'

const PAIRS_CLUSTER = [
  { id: 'tdupont', login: 'tdupont', initiale: 'T', zone: 'f2' as ZoneDemo, rangee: 0, place: 2, poste: 'f2r1s11', projet: 'minishell', etat: 'en_cours' as const, detail: 'en cours', duree: '1\u00A0h\u00A045' },
  { id: 'camille', login: 'camille', initiale: 'C', zone: 'f2' as ZoneDemo, rangee: 1, place: 4, poste: 'f2r4s6', projet: 'minishell', etat: 'valide' as const, detail: 'validé à 125', duree: '3\u00A0h\u00A010' },
  { id: 'mbernard', login: 'mbernard', initiale: 'M', zone: 'f4' as ZoneDemo, rangee: 1, place: 1, poste: 'f4r6s2', projet: 'minishell', etat: 'en_cours' as const, detail: 'en cours', duree: '4\u00A0h\u00A005' },
  { id: 'knguyen', login: 'knguyen', initiale: 'K', zone: 'f1' as ZoneDemo, rangee: 0, place: 3, poste: 'f1r3s9', projet: 'minishell', etat: 'valide' as const, detail: 'validé à 100', duree: '50\u00A0min' },
  { id: 'aleclerc', login: 'aleclerc', initiale: 'A', zone: 'f2' as ZoneDemo, rangee: 2, place: 1, poste: 'f2r5s3', projet: 'cub3d', etat: 'en_cours' as const, detail: 'en cours', duree: '2\u00A0h\u00A020' },
  { id: 'lpetit', login: 'lpetit', initiale: 'L', zone: 'f6' as ZoneDemo, rangee: 0, place: 4, poste: 'f6r2s8', projet: 'cub3d', etat: 'valide' as const, detail: 'validé à 125', duree: '1\u00A0h\u00A015' },
] as const

const OCCUPES_FOND: Record<ZoneDemo, number[]> = {
  f1: [0, 2, 5, 7, 10, 14, 16],
  f2: [0, 1, 4, 6, 8, 9, 12, 15, 17],
  f4: [1, 3, 5, 8, 11, 13, 16],
  f6: [0, 3, 6, 9, 12, 14],
}

const PROJETS_SIM_DEMO = [
  { id: 'taskmaster', nom: 'taskmaster', bloc: 'Unix/Kernel', xp: 9450, jours: 21, noteDefaut: 100 as const },
  { id: 'ft_nmap', nom: 'ft_nmap', bloc: 'System admin.', xp: 12600, jours: 21, noteDefaut: 100 as const },
  { id: 'iot', nom: 'Inception Of Things', bloc: 'Suite · System admin.', xp: 25450, jours: 21, noteDefaut: 125 as const },
  { id: 'rainfall', nom: 'Rainfall', bloc: 'Security', xp: 25200, jours: 21, noteDefaut: 100 as const },
] as const

const NOTES_DEMO = [80, 100, 125] as const

const ENTREES_PALETTE_DEMO = [
  { groupe: 'CONCEPTS', titre: 'File descriptors et pipes', meta: 'minishell', mots: 'minishell pipe fd dup2 fork' },
  { groupe: 'CONCEPTS', titre: 'Mutex et interblocage', meta: 'philosophers', mots: 'philosophers mutex deadlock thread' },
  { groupe: 'CONCEPTS', titre: 'Multiplexage poll() / epoll', meta: 'webserv', mots: 'webserv socket poll http' },
  { groupe: 'NAVIGATION', titre: 'Cluster · pairs en direct', meta: '/cluster', mots: 'cluster peer f2 aide' },
  { groupe: 'NAVIGATION', titre: 'Simulateur RNCP 6 & 7', meta: '/projets', mots: 'rncp simulateur level plan' },
  { groupe: 'NAVIGATION', titre: 'Progression et courbe', meta: '/progression', mots: 'progression courbe serie heures' },
] as const

const JOURS_DEMO = [0, 2, 4, 0, 3, 5, 2, 0, 2, 4, 3, 6, 5, 6] as const

export function SectionFonctionnalites({ lienConnexion }: { lienConnexion: string }) {
  return (
    <div className="relative bg-ink text-bone">
      {/* Ligne d'horizon lumineuse : transition claire -> carbone */}
      <div aria-hidden="true" className="landing-horizon-ligne h-px w-full" />

      {/* Bande 1 : 4 repères factuels */}
      <section className="border-b border-white/[0.06]">
        <div className="mx-auto grid w-full max-w-[1160px] grid-cols-2 divide-y divide-white/[0.06] px-5 md:grid-cols-4 md:divide-x md:divide-y-0 md:px-10">
          {PREUVES.map((p) => (
            <div key={p.label} data-reveal className="flex flex-col gap-1 px-4 py-7 first:pl-0 md:px-6 md:py-9">
              <span className="font-titre text-[26px] leading-none font-extrabold tracking-[-0.04em] text-bone sm:text-[30px]">
                {p.chiffre}
              </span>
              <span className="mt-1 text-[13px] font-medium text-bone/90">{p.label}</span>
              <span className="font-mono text-[11px] text-[#8A8E99]">{p.detail}</span>
            </div>
          ))}
        </div>
      </section>

      <ChapitreAteliers />

      <ChapitreCluster />

      <ChapitreRncp />

      <ChapitreProgressionEtPalette />

      <section className="border-t border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-10 px-5 py-20 md:px-10 md:py-24">
          <div data-reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[11px] tracking-[0.12em] text-ember uppercase">05 · Open source &amp; confiance</span>
              <h2 className="titre-point font-titre text-[32px] leading-[1.06] font-extrabold tracking-[-0.04em] text-balance text-bone lowercase sm:text-[40px]">
                Lecture seule, code ouvert
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <a
                href={DEPOT}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-[6px] bg-bone px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-bone/90 ${focus}`}
              >
                <IconeGitHub className="size-3.5" />
                Voir le code sur GitHub ↗
              </a>
              <a
                href="/confidentialite"
                className={`rounded-[6px] border border-white/[0.1] bg-night px-4 py-2 text-[13px] font-medium text-bone transition-colors hover:border-white/[0.2] ${focus}`}
              >
                Lire la politique de confidentialité →
              </a>
            </div>
          </div>

          <div data-reveal className="surface-v8 grid overflow-hidden rounded-[10px] border border-white/[0.07] bg-night md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-2.5 border-b border-white/[0.06] p-6 md:border-r lg:border-b-0">
              <span className="font-mono text-[11px] text-ember">01 · OAUTH INTRA V2</span>
              <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">Aucune écriture sur ton compte</h3>
              <p className="text-[13.5px] leading-[22px] text-mist">
                Connexion en <span className="font-mono text-[12px] text-bone">scope=public</span>. Horizon lit ton cursus pour
                calculer tes vues et révoque tes jetons dès ta déconnexion.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 border-b border-white/[0.06] p-6 lg:border-r lg:border-b-0">
              <span className="font-mono text-[11px] text-ember">02 · CACHE MÉMOIRE 60&nbsp;S</span>
              <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">Rien sur disque, zéro tracker</h3>
              <p className="text-[13.5px] leading-[22px] text-mist">
                Tes données vivent au plus 60&nbsp;secondes en RAM, puis sont purgées. Cookie chiffré 2&nbsp;h, CSP stricte
                <span className="font-mono text-[12px] text-bone"> script-src &apos;self&apos;</span>, hébergé à Francfort (UE).
              </p>
            </div>
            <div className="flex flex-col gap-2.5 border-b border-white/[0.06] p-6 md:border-r md:border-b-0">
              <span className="font-mono text-[11px] text-ember">03 · ESPRIT 42</span>
              <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">Apprendre sans IA</h3>
              <p className="text-[13.5px] leading-[22px] text-mist">
                Aucun corrigé, aucune IA qui code à ta place. Des ateliers pour tester tes hypothèses et le cluster en direct
                pour échanger entre étudiants.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 p-6">
              <span className="font-mono text-[11px] text-ember">04 · OPEN SOURCE · MIT</span>
              <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">Code ouvert, vérifiable</h3>
              <p className="text-[13.5px] leading-[22px] text-mist">
                Tout le code est public sur GitHub. Tu peux vérifier ce qu’Horizon fait de tes données, signaler un bug ou
                proposer une page.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-cta-halo relative border-t border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col items-center gap-7 px-5 py-24 text-center md:px-10 md:py-28">
          <div data-reveal className="flex flex-col items-center gap-6">
            <svg viewBox="0 0 160 64" aria-hidden="true" className="w-32">
              <line x1="8" y1="42" x2="152" y2="42" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <path d="M48 42 A32 32 0 0 1 112 42 Z" fill="#F4F2EC" />
              <path d="M54 49 A32 32 0 0 0 106 49 Z" fill="#FF7A1A" />
            </svg>
            <h2 className="max-w-[16ch] font-titre text-[36px] leading-[1.04] font-extrabold tracking-[-0.045em] text-balance text-bone lowercase sm:text-[52px]">
              Prêt à ouvrir ton copilote&nbsp;<span className="text-ember">?</span>
            </h2>
            <p className="max-w-[48ch] text-[15.5px] leading-[24px] text-mist">
              Retrouve tes projets en cours, les ateliers interactifs, tes pairs au cluster et ton simulateur RNCP en un clic.
            </p>
            <div className="flex flex-col items-center gap-3 pt-1">
              <a
                href={lienConnexion}
                className={`landing-bouton inline-flex h-12 items-center justify-center gap-3 rounded-[8px] bg-bone px-7 font-titre text-[14.5px] font-bold tracking-[-0.015em] text-ink hover:bg-bone/90 ${focus}`}
              >
                <span>Se connecter avec 42</span>
                <span aria-hidden="true" className="text-ember">
                  →
                </span>
              </a>
              <span className="font-mono text-[11.5px] text-[#8A8E99]">Accès en lecture seule · sans création de compte</span>
            </div>
          </div>
        </div>

        <footer className="border-t border-white/[0.06]">
          <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-[12px] text-[#8A8E99] md:px-10">
            <span translate="no" className="font-titre text-[14px] font-extrabold tracking-[-0.04em] text-bone lowercase">
              horizon<span className="text-ember">.</span>
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <span>OAuth 42 · lecture seule</span>
              <span>Hébergé en UE (Francfort)</span>
              <a
                href={DEPOT}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-[4px] text-[#B9BAC2] transition-colors hover:text-bone ${focus}`}
              >
                <IconeGitHub className="size-3" />
                Open source · MIT
              </a>
              <a href="/confidentialite" className={`rounded-[4px] transition-colors hover:text-bone ${focus}`}>
                Politique de confidentialité
              </a>
            </div>
          </div>
        </footer>
      </section>
    </div>
  )
}


function ChapitreAteliers() {
  const [onglet, setOnglet] = useState<OngletAtelier>('minishell')
  const [fdFerme, setFdFerme] = useState(true)
  const [ordrePairImpair, setOrdrePairImpair] = useState(true)
  const [socketActif, setSocketActif] = useState(0)

  const courant = ATELIERS.find((a) => a.id === onglet) ?? ATELIERS[0]!

  return (
    <section id="ateliers" className="border-b border-white/[0.06]">
      <div className="mx-auto grid w-full max-w-[1160px] items-center gap-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-12">
        <div data-reveal className="flex flex-col gap-6 lg:col-span-5">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-[11px] tracking-[0.12em] text-ember uppercase">01 · Comprendre &amp; Ateliers</span>
            <h2 className="titre-point font-titre text-[34px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance text-bone lowercase sm:text-[42px]">
              Comprendre en manipulant
            </h2>
            <p className="text-[15px] leading-[24px] text-mist">
              Chaque projet est découpé en concepts que tu manipules pour comprendre les pièges avant même d’écrire ton code.{' '}
              <span className="text-bone">Pas de corrigé, pas d’IA qui répond à ta place&nbsp;: tu prédis, tu testes, tu comprends.</span>
            </p>
          </div>

          <div role="group" aria-label="Exemples d’ateliers" className="flex flex-col divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {ATELIERS.map((a) => {
              const actif = a.id === onglet
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => setOnglet(a.id)}
                  className={`flex cursor-pointer flex-col gap-1 py-4 text-left transition-colors ${focus}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5">
                      <span aria-hidden="true" className={`size-1.5 rounded-full ${actif ? 'bg-ember' : 'bg-white/[0.15]'}`} />
                      <span className={`font-titre text-[15px] font-bold tracking-[-0.02em] ${actif ? 'text-bone' : 'text-mist hover:text-bone'}`}>
                        {a.nom}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-[#8A8E99]">{a.cercle}</span>
                  </span>
                  {actif && <span className="pl-4 text-[13px] leading-[20px] text-mist">{a.resume}</span>}
                </button>
              )
            })}
          </div>
        </div>

        <div
          data-reveal
          className="surface-v8 landing-grille-fond relative flex min-h-[380px] flex-col justify-between gap-5 overflow-hidden rounded-[10px] border border-white/[0.08] bg-night p-6 md:p-8 lg:col-span-7"
        >
          <IllustrationProjet projet={courant.id} />

          <div className="relative z-1 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-[11px] text-ember uppercase">
                Atelier interactif · {courant.nom}
              </span>
              <span className="font-display text-[17px] font-semibold text-bone">{courant.titre}</span>
            </div>
            <span className="rounded-[4px] border border-white/[0.08] bg-ink px-2.5 py-1 font-mono text-[11px] text-mist">
              vérifié Docker
            </span>
          </div>

          {onglet === 'minishell' && (
            <div className="relative z-1 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-white/[0.07] bg-ink px-4 py-2.5 font-mono text-[12.5px]">
                <span className="text-bone">
                  <span className="text-mist">$ </span>cat notes.txt <span className="text-ember">|</span> grep todo{' '}
                  <span className="text-ember">|</span> wc -l
                </span>
                <span className={fdFerme ? 'text-ember' : 'text-rose'}>
                  {fdFerme ? 'EOF reçu · sortie 4' : 'BLOQUÉ · attend EOF'}
                </span>
              </div>

              {/* Schéma SVG pipeline animé */}
              <div className="overflow-x-auto">
              <svg viewBox="0 0 560 112" role="img" aria-label="Schéma du pipeline minishell" className="w-full min-w-[480px]">
                <rect x="6" y="24" width="112" height="58" rx="6" className="fill-raised stroke-white/[0.12]" strokeWidth="1" />
                <text x="62" y="49" textAnchor="middle" className="fill-bone font-mono text-[12px]">
                  cat
                </text>
                <text x="62" y="67" textAnchor="middle" className="fill-mist font-mono text-[10px]">
                  stdout → fd[1]
                </text>

                <line
                  x1="118"
                  y1="53"
                  x2="218"
                  y2="53"
                  strokeWidth="2"
                  className="landing-flux-dash stroke-ember"
                />
                <text x="168" y="42" textAnchor="middle" className="fill-mist font-mono text-[10px]">
                  pipe 0
                </text>

                <rect x="218" y="24" width="124" height="58" rx="6" className="fill-raised stroke-white/[0.12]" strokeWidth="1" />
                <text x="280" y="49" textAnchor="middle" className="fill-bone font-mono text-[12px]">
                  grep todo
                </text>
                <text x="280" y="67" textAnchor="middle" className="fill-mist font-mono text-[10px]">
                  stdin ← fd[0]
                </text>

                <line
                  x1="342"
                  y1="53"
                  x2="442"
                  y2="53"
                  strokeWidth="2"
                  className={fdFerme ? 'landing-flux-dash stroke-ember' : 'stroke-rose'}
                />
                <text x="392" y="42" textAnchor="middle" className={`font-mono text-[10px] ${fdFerme ? 'fill-ember' : 'fill-rose'}`}>
                  {fdFerme ? 'EOF OK' : 'fd[1] ouvert'}
                </text>

                <rect
                  x="442"
                  y="24"
                  width="112"
                  height="58"
                  rx="6"
                  className={fdFerme ? 'fill-raised stroke-ember/60' : 'fill-raised stroke-rose/70'}
                  strokeWidth="1.2"
                />
                <text x="498" y="49" textAnchor="middle" className="fill-bone font-mono text-[12px]">
                  wc -l
                </text>
                <text x="498" y="67" textAnchor="middle" className={`font-mono text-[10px] ${fdFerme ? 'fill-ember' : 'fill-rose'}`}>
                  {fdFerme ? 'exit 0' : 'wait read()…'}
                </text>
              </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-white/[0.07] bg-ink/90 px-4 py-3">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-medium text-bone">Fermer fd[1] dans le processus parent</span>
                  <span className="text-[12px] text-mist">
                    {fdFerme
                      ? 'Plus aucun écrivain ouvert\u00A0: wc -l reçoit EOF et rend la main.'
                      : 'Le parent tient encore le bout d’écriture\u00A0: wc -l attend indéfiniment.'}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fdFerme}
                  onClick={() => setFdFerme((v) => !v)}
                  className={`landing-bouton cursor-pointer rounded-[6px] border px-3 py-1.5 font-mono text-[12px] ${focus} ${
                    fdFerme
                      ? 'border-ember/50 bg-ember/15 text-ember'
                      : 'border-rose/50 bg-rose/15 text-rose'
                  }`}
                >
                  {fdFerme ? 'close(fd[1]) · ON' : 'close(fd[1]) · OFF'}
                </button>
              </div>
            </div>
          )}

          {onglet === 'philosophers' && (
            <div className="relative z-1 flex flex-col gap-5">
              <div className="flex items-center justify-between rounded-[6px] border border-white/[0.07] bg-ink px-4 py-2.5 font-mono text-[12.5px]">
                <span className="text-bone">
                  <span className="text-mist">$ </span>./philo 5 800 200 200
                </span>
                <span className={ordrePairImpair ? 'text-ember' : 'text-rose'}>
                  {ordrePairImpair ? '0 interblocage' : 'DEADLOCK · 5/5 bloqués'}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2.5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const mange = ordrePairImpair && (n === 1 || n === 3)
                  const attend = ordrePairImpair && !mange
                  return (
                    <div
                      key={n}
                      className={`flex flex-col items-center gap-1.5 rounded-[8px] border p-3 text-center ${
                        mange
                          ? 'border-ember/50 bg-raised'
                          : attend
                            ? 'border-white/[0.07] bg-ink'
                            : 'border-rose/50 bg-rose/[0.06]'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-mist">P{n}</span>
                      <span className={`size-2 rounded-full ${mange ? 'bg-ember' : attend ? 'bg-bone/30' : 'bg-rose'}`} />
                      <span className={`font-mono text-[10.5px] ${mange ? 'text-ember' : attend ? 'text-mist' : 'text-rose'}`}>
                        {mange ? 'mange' : attend ? 'pense' : 'bloqué'}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-white/[0.07] bg-ink/90 px-4 py-3">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-medium text-bone">Ordre asymétrique pair / impair</span>
                  <span className="text-[12px] text-mist">
                    {ordrePairImpair
                      ? 'Les philosophes pairs prennent la fourchette droite d’abord\u00A0: cycle brisé.'
                      : 'Tous prennent leur fourchette gauche en même temps\u00A0: blocage circulaire.'}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={ordrePairImpair}
                  onClick={() => setOrdrePairImpair((v) => !v)}
                  className={`landing-bouton cursor-pointer rounded-[6px] border px-3 py-1.5 font-mono text-[12px] ${focus} ${
                    ordrePairImpair ? 'border-ember/50 bg-ember/15 text-ember' : 'border-rose/50 bg-rose/15 text-rose'
                  }`}
                >
                  {ordrePairImpair ? 'Asymétrique · ON' : 'Naïf · DEADLOCK'}
                </button>
              </div>
            </div>
          )}

          {onglet === 'webserv' && (
            <div className="relative z-1 flex flex-col gap-5">
              <div className="flex items-center justify-between rounded-[6px] border border-white/[0.07] bg-ink px-4 py-2.5 font-mono text-[12.5px]">
                <span className="text-bone">poll(fds, 3, -1)</span>
                <span className="text-ember">1 process · 0 read bloquant</span>
              </div>

              <div className="flex flex-col gap-2">
                {[
                  { fd: 'FD 4', client: 'GET /index.html HTTP/1.1', revents: 'POLLIN', action: 'recv() 184 octets → parser' },
                  { fd: 'FD 5', client: 'POST /upload (chunk 2/4)', revents: 'POLLIN', action: 'buffer partiel, attend suite' },
                  { fd: 'FD 6', client: '200 OK · style.css', revents: 'POLLOUT', action: 'send() 4 096 octets' },
                ].map((s, idx) => (
                  <button
                    key={s.fd}
                    type="button"
                    onClick={() => setSocketActif(idx)}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-left transition-colors ${focus} ${
                      socketActif === idx ? 'border-white/[0.16] bg-raised' : 'border-white/[0.06] bg-ink hover:border-white/[0.12]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`font-mono text-[12px] ${socketActif === idx ? 'text-ember' : 'text-mist'}`}>{s.fd}</span>
                      <span className="truncate font-mono text-[12px] text-bone">{s.client}</span>
                    </div>
                    <span className="shrink-0 rounded-[4px] border border-white/[0.08] bg-night px-2 py-0.5 font-mono text-[10.5px] text-ember">
                      {s.revents}
                    </span>
                  </button>
                ))}
              </div>

              <p className="rounded-[8px] border border-white/[0.07] bg-ink/90 px-4 py-3 font-mono text-[12px] text-mist">
                Étape courante&nbsp;:{' '}
                <span className="text-bone">
                  {[
                    'FD 4 prêt en lecture\u00A0: on lit sans jamais bloquer FD 5 ni FD 6.',
                    'FD 5 reçoit un corps en plusieurs morceaux\u00A0: on garde l’état jusqu’au dernier chunk.',
                    'FD 6 prêt en écriture\u00A0: on pousse la réponse HTTP sans saturer le tampon noyau.',
                  ][socketActif]}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}


function ChapitreCluster() {
  const [zone, setZone] = useState<ZoneDemo>('f2')
  const [filtre, setFiltre] = useState<'tous' | 'en_cours' | 'valide'>('tous')
  const [selection, setSelection] = useState<string>('tdupont')

  const pairsFiltres = PAIRS_CLUSTER.filter((p) => (filtre === 'tous' ? true : p.etat === filtre))
  const pairsDansZone = pairsFiltres.filter((p) => p.zone === zone)
  const occupes = new Set(OCCUPES_FOND[zone])
  const pairParCase = new Map(pairsDansZone.map((p) => [p.rangee * 6 + p.place, p]))

  return (
    <section id="cluster" className="border-b border-white/[0.06]">
      <div className="mx-auto grid w-full max-w-[1160px] items-center gap-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-12">
        <div
          data-reveal
          className="surface-v8 order-2 flex flex-col gap-5 rounded-[10px] border border-white/[0.08] bg-night p-6 md:p-7 lg:order-1 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
            <div role="group" aria-label="Zones du cluster en démonstration" className="flex items-center gap-1">
              {(['f1', 'f2', 'f4', 'f6'] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  aria-pressed={zone === z}
                  onClick={() => setZone(z)}
                  className={`cursor-pointer rounded-[6px] px-3 py-1 font-mono text-[12px] transition-colors ${focus} ${
                    zone === z ? 'bg-bone font-medium text-ink' : 'text-mist hover:bg-raised hover:text-bone'
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Filtrer les pairs de démonstration" className="flex gap-0.5 rounded-[6px] border border-white/[0.07] bg-ink p-0.5">
              {(
                [
                  ['tous', 'Tous'],
                  ['en_cours', 'En cours'],
                  ['valide', 'Validé'],
                ] as const
              ).map(([id, libelle]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filtre === id}
                  onClick={() => setFiltre(id)}
                  className={`cursor-pointer rounded-[4px] px-2.5 py-1 text-[11.5px] transition-colors ${focus} ${
                    filtre === id ? 'bg-raised font-medium text-bone' : 'text-mist hover:text-bone'
                  }`}
                >
                  {libelle}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-[8px] border border-white/[0.06] bg-ink p-4">
            <div className="flex items-center justify-between font-mono text-[10.5px] text-[#8A8E99]">
              <span>PLAN SIMPLIFIÉ · CLUSTER {zone.toUpperCase()}</span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-ember">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
                  pair sur ton projet
                </span>
                <span className="flex items-center gap-1.5 text-mist">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-bone/30" />
                  occupé
                </span>
              </span>
            </div>
            {/* 3 colonnes en mobile : « f2r1s11 » ne tient pas dans une case de 36 px. */}
            <div className="grid grid-cols-3 gap-2 pt-1 sm:grid-cols-6">
              {Array.from({ length: 18 }, (_, i) => {
                const pair = pairParCase.get(i)
                const occupe = occupes.has(i)
                if (pair) {
                  const actif = selection === pair.id
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelection(pair.id)}
                      className={`landing-bouton flex h-9 cursor-pointer items-center justify-center rounded-[5px] border font-mono text-[11px] ${focus} ${
                        actif
                          ? 'border-ember bg-ember text-ink font-semibold'
                          : 'border-ember/50 bg-ember/15 text-ember hover:bg-ember/25'
                      }`}
                    >
                      {pair.poste}
                    </button>
                  )
                }
                return (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={`h-9 rounded-[5px] border ${
                      occupe ? 'border-white/[0.07] bg-raised' : 'border-white/[0.03] bg-night/50'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          <ul className="grid gap-2.5 sm:grid-cols-2">
            {pairsFiltres.slice(0, 4).map((p) => {
              const actif = selection === p.id
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelection(p.id)
                      setZone(p.zone)
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border px-3.5 py-2.5 text-left transition-colors ${focus} ${
                      actif ? 'border-white/[0.18] bg-raised' : 'border-white/[0.06] bg-ink/70 hover:border-white/[0.12]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-night font-titre text-[11px] font-bold text-bone">
                        {p.initiale}
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-[13px] font-medium text-bone">{p.login}</span>
                        <span className={`font-mono text-[11px] ${p.etat === 'en_cours' ? 'text-ember' : 'text-mist'}`}>
                          {p.projet} · {p.detail}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-[4px] border border-white/[0.08] bg-ink px-2 py-0.5 font-mono text-[11.5px] ${
                        p.etat === 'en_cours' ? 'text-ember' : 'text-bone'
                      }`}
                    >
                      {p.poste}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div data-reveal className="order-1 flex flex-col gap-5 lg:order-2 lg:col-span-5">
          <span className="font-mono text-[11px] tracking-[0.12em] text-ember uppercase">02 · Cluster &amp; Peer-to-peer</span>
          <h2 className="titre-point font-titre text-[34px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance text-bone lowercase sm:text-[42px]">
            Trouver tes pairs à deux rangées
          </h2>
          <p className="text-[15px] leading-[24px] text-mist">
            42 repose sur le peer-to-peer. Au lieu de rester bloqué seul devant un segfault, repère en direct qui bosse sur le
            même projet que toi — ou qui l’a déjà validé — et va lui parler à son poste.
          </p>
          <ul className="flex flex-col gap-2.5 border-t border-white/[0.06] pt-5 text-[13.5px] text-bone/90">
            <li className="flex items-center gap-2.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
              Étudiants en cours et déjà validés regroupés par projet
            </li>
            <li className="flex items-center gap-2.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
              <span>
                Filtrage instantané par cluster (<span className="font-mono text-[12px] text-bone">f1</span>,{' '}
                <span className="font-mono text-[12px] text-bone">f2</span>,{' '}
                <span className="font-mono text-[12px] text-bone">f4</span>,{' '}
                <span className="font-mono text-[12px] text-bone">f6</span>…) et recherche login/poste
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
              Comptes du staff écartés automatiquement, présences actualisées toutes les 60&nbsp;s
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}


function ChapitreRncp() {
  const [planDemo, setPlanDemo] = useState<Record<string, 80 | 100 | 125>>({
    taskmaster: 100,
    ft_nmap: 100,
    iot: 125,
  })

  const xpPlan = PROJETS_SIM_DEMO.reduce((acc, p) => {
    const note = planDemo[p.id]
    return note ? acc + Math.round((p.xp * note) / 100) : acc
  }, 0)
  const niveauBase = 17.42
  const niveauSimule = Math.min(22.5, niveauBase + (xpPlan / 53_863) * 3.66)
  const pctBase = Math.min(100, (niveauBase / 21) * 100)
  const pctSimule = Math.min(100, (niveauSimule / 21) * 100)
  const atteint = niveauSimule >= 21

  const basculerProjet = (id: string, noteDefaut: 80 | 100 | 125) => {
    setPlanDemo((prev) => {
      if (prev[id] !== undefined) {
        const { [id]: _, ...reste } = prev
        return reste
      }
      return { ...prev, [id]: noteDefaut }
    })
  }

  return (
    <section id="rncp" className="border-b border-white/[0.06]">
      <div className="mx-auto grid w-full max-w-[1160px] items-center gap-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-12">
        <div data-reveal className="flex flex-col gap-5 lg:col-span-5">
          <span className="font-mono text-[11px] tracking-[0.12em] text-ember uppercase">03 · Objectif RNCP 6 &amp; 7</span>
          <h2 className="titre-point font-titre text-[34px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance text-bone lowercase sm:text-[42px]">
            Le chemin le plus court vers ton titre
          </h2>
          <p className="text-[15px] leading-[24px] text-mist">
            Compare les 4&nbsp;options RNCP, suis tes conditions communes et tes blocs en temps réel, puis teste tes projets
            à 80, 100 ou 125 pour savoir exactement où t’amène ton plan.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11.5px] text-mist">
            <span className="rounded-[4px] border border-white/[0.07] bg-night px-2.5 py-1">RNCP 6 · Web &amp; mobile</span>
            <span className="rounded-[4px] border border-white/[0.07] bg-night px-2.5 py-1">RNCP 6 · Applicatif</span>
            <span className="rounded-[4px] border border-ember/35 bg-night px-2.5 py-1 text-bone">RNCP 7 · Systèmes &amp; réseaux</span>
            <span className="rounded-[4px] border border-white/[0.07] bg-night px-2.5 py-1">RNCP 7 · Data &amp; IA</span>
          </div>
        </div>

        <div
          data-reveal
          className="surface-v8 flex flex-col gap-5 rounded-[10px] border border-white/[0.08] bg-night p-6 md:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[11px] text-mist uppercase">Projection · RNCP 7 Systèmes &amp; réseaux</span>
              <p className="font-titre text-[34px] leading-none font-extrabold tracking-[-0.04em] text-bone tabular-nums sm:text-[40px]">
                {niveau(niveauBase)}
                {' → '}
                <span className={niveauSimule > niveauBase ? 'text-ember' : 'text-bone'}>{niveau(niveauSimule)}</span>
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={`font-mono text-[12px] ${atteint ? 'text-ember' : 'text-mist'}`}>
                {atteint ? 'Seuil level 21 atteint' : `Encore ${niveau(21 - niveauSimule)} de level`}
              </span>
              <span className="font-mono text-[11.5px] text-[#8A8E99] tabular-nums">+{milliers.format(xpPlan)}&nbsp;XP simulés</span>
            </div>
          </div>

          <svg className="h-[3px] w-full" aria-hidden="true">
            <rect width="100%" height="100%" rx="1.5" className="fill-white/[0.08]" />
            <rect width={`${pctSimule}%`} height="100%" rx="1.5" className="fill-ember" />
            <rect width={`${pctBase}%`} height="100%" rx="1.5" className="fill-bone" />
          </svg>

          <ul className="flex flex-col divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {PROJETS_SIM_DEMO.map((p) => {
              const note = planDemo[p.id]
              const actif = note !== undefined
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <label className="flex min-w-0 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={actif}
                      onChange={() => basculerProjet(p.id, p.noteDefaut)}
                      className={`size-4 shrink-0 cursor-pointer rounded-[4px] accent-ember ${focus}`}
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className={`truncate text-[14px] font-medium ${actif ? 'text-bone' : 'text-mist'}`}>{p.nom}</span>
                      <span className="font-mono text-[11px] text-[#8A8E99]">
                        {p.bloc} · {p.jours}&nbsp;j
                      </span>
                    </span>
                  </label>
                  {actif ? (
                    <div
                      role="group"
                      aria-label={`Note simulée pour ${p.nom}`}
                      className="flex gap-0.5 rounded-[6px] border border-white/[0.08] bg-ink p-0.5"
                    >
                      {NOTES_DEMO.map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-pressed={note === n}
                          onClick={() => setPlanDemo((prev) => ({ ...prev, [p.id]: n }))}
                          className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-mono text-[11.5px] tabular-nums transition-colors ${focus} ${
                            note === n ? 'bg-bone font-medium text-ink' : 'text-mist hover:text-bone'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="font-mono text-[12px] text-[#8A8E99] tabular-nums">+{milliers.format(p.xp)}&nbsp;XP</span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}


function ChapitreProgressionEtPalette() {
  const [requete, setRequete] = useState('')
  const filtre = requete.trim().toLowerCase()
  const resultats = ENTREES_PALETTE_DEMO.filter(
    (e) => filtre === '' || `${e.titre} ${e.meta} ${e.mots}`.toLowerCase().includes(filtre),
  )

  return (
    <section id="progression">
      <div className="mx-auto grid w-full max-w-[1160px] gap-5 px-5 py-20 md:px-10 md:py-24 lg:grid-cols-12">
        <article
          data-reveal
          className="surface-v8 flex flex-col justify-between gap-6 rounded-[10px] border border-white/[0.07] bg-night p-6 md:p-7 lg:col-span-7"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] tracking-[0.12em] text-ember uppercase">04 · Progression</span>
              <span className="font-mono text-[11.5px] text-ember">série 6&nbsp;j · record 14&nbsp;j</span>
            </div>
            <h2 className="titre-point font-titre text-[26px] leading-[1.08] font-extrabold tracking-[-0.035em] text-bone lowercase sm:text-[32px]">
              Suivre ton rythme au cluster
            </h2>
            <p className="max-w-[54ch] text-[14px] leading-[22px] text-mist">
              Courbe lissée de ton level, temps passé au cluster sur les 5&nbsp;dernières semaines et série de jours
              consécutifs calculée depuis tes sessions de log.
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-[8px] border border-white/[0.07] bg-ink p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-4">
                <span className="font-titre text-[28px] font-extrabold tracking-[-0.04em] text-bone tabular-nums">17.42</span>
                <span className="font-mono text-[12px] text-mist tabular-nums">112,5&nbsp;h · 5&nbsp;sem.</span>
              </div>
              <span className="font-mono text-[11px] text-[#8A8E99]">minishell validé à 125</span>
            </div>

            <svg viewBox="0 0 540 112" aria-hidden="true" className="h-28 w-full">
              <defs>
                <linearGradient id="landing-courbe-aire" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF7A1A" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#FF7A1A" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="12" x2="540" y2="12" strokeWidth="1" className="stroke-white/[0.05]" />
              <line x1="0" y1="58" x2="540" y2="58" strokeWidth="1" className="stroke-white/[0.05]" />
              <line x1="0" y1="102" x2="540" y2="102" strokeWidth="1" className="stroke-white/[0.08]" />
              <path
                d="M 8 98 C 70 95, 115 86, 180 73 C 250 59, 300 47, 375 31 C 440 18, 485 15, 532 10 L 532 102 L 8 102 Z"
                fill="url(#landing-courbe-aire)"
              />
              <path
                d="M 8 98 C 70 95, 115 86, 180 73 C 250 59, 300 47, 375 31 C 440 18, 485 15, 532 10"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-ember"
              />
              <circle cx="532" cy="10" r="4" strokeWidth="2" className="fill-bone stroke-ember" />
            </svg>

            <div className="flex flex-col gap-1.5 border-t border-white/[0.06] pt-3">
              <div className="flex justify-between font-mono text-[10.5px] text-mist">
                <span>14 DERNIERS JOURS</span>
                <span className="text-ember">6&nbsp;j consécutifs</span>
              </div>
              <div className="grid grid-cols-14 gap-1.5" aria-hidden="true">
                {JOURS_DEMO.map((h, i) => (
                  <span
                    key={i}
                    className={`h-3 rounded-[3px] ${
                      h === 0
                        ? 'bg-raised'
                        : i >= 8
                          ? h >= 5
                            ? 'bg-ember'
                            : 'bg-ember/55'
                          : h >= 4
                            ? 'bg-bone/45'
                            : 'bg-bone/20'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </article>

        <article
          data-reveal
          className="surface-v8 flex flex-col justify-between gap-5 rounded-[10px] border border-white/[0.07] bg-night p-6 md:p-7 lg:col-span-5"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] tracking-[0.12em] text-mist uppercase">Raccourci global</span>
              <kbd className="rounded-[4px] border border-white/[0.1] bg-ink px-2 py-0.5 font-mono text-[11px] text-bone">⌘&nbsp;K</kbd>
            </div>
            <h2 className="titre-point font-titre text-[26px] leading-[1.08] font-extrabold tracking-[-0.035em] text-bone lowercase sm:text-[30px]">
              Tout au clavier
            </h2>
            <p className="text-[14px] leading-[22px] text-mist">
              Saute vers un projet, un concept précis ou ton simulateur sans lever les mains du clavier.
            </p>
          </div>

          <div className="palette-ombre flex flex-col overflow-hidden rounded-[8px] border border-white/[0.1] bg-[#111318]">
            <div className="flex h-11 items-center gap-2 border-b border-white/[0.06] px-3.5 focus-within:bg-white/[0.03] focus-within:shadow-[inset_0_-2px_0_var(--color-ember)]">
              <input
                type="search"
                value={requete}
                onChange={(e) => setRequete(e.target.value)}
                aria-label="Tester la palette de commandes"
                placeholder="Essaie « pipe », « cluster », « rncp »…"
                className="h-full w-full bg-transparent text-[13px] text-bone outline-none placeholder:text-[#8A8E99]"
              />
              <span aria-hidden="true" className="shrink-0 font-mono text-[10.5px] text-[#8A8E99]">
                esc
              </span>
            </div>
            <ul className="flex min-h-[176px] flex-col gap-0.5 p-2">
              {resultats.length === 0 ? (
                <li className="px-2.5 py-4 text-[12.5px] text-mist">Aucun résultat pour «&nbsp;{requete.trim()}&nbsp;».</li>
              ) : (
                resultats.slice(0, 4).map((r, idx) => (
                  <li
                    key={r.titre}
                    className={`flex items-center justify-between gap-3 rounded-[6px] px-2.5 py-2 text-[12.5px] ${
                      idx === 0 ? 'bg-[#1A1D24] text-bone' : 'text-[#9A9EA9]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${idx === 0 ? 'bg-ember' : 'bg-transparent'}`} />
                      <span className="truncate font-medium">{r.titre}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] text-[#8A8E99]">{r.meta}</span>
                  </li>
                ))
              )}
            </ul>
            <div aria-hidden="true" className="flex items-center justify-between border-t border-white/[0.05] px-3.5 py-2 font-mono text-[10.5px] text-[#8A8E99]">
              <span>↑↓ naviguer · ↵ ouvrir</span>
              <span>⌘K</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}
