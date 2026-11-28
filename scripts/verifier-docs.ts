// Banc d'auteur : rejoue chaque `verif` des pages Docs dans `bash --posix` (Docker requis, pas de CI).
// Usage : npm run docs:verifier [-- projet...]  (sans argument : tous les projets)
import { spawnSync } from 'node:child_process'
import { PROJETS_DOCS, type Bloc, type Prediction, type ProjetDocs } from '../src/partage/docs.js'
import { pageDocs, projetDocs } from '../src/server/docs/registre.js'

type Banc = { image: string; dockerfile: string; plateforme?: string; options?: string[] }
const BANCS: Record<ProjetDocs, Banc> = {
  minishell: { image: 'horizon-docs-verif:22.04', dockerfile: 'scripts/verifier-docs.Dockerfile' },
  libft: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  ft_printf: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  get_next_line: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  born2beroot: { image: 'horizon-docs-verif-born2beroot:13', dockerfile: 'scripts/verifier-docs-born2beroot.Dockerfile' },
  push_swap: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  pipex: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  minitalk: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  so_long: { image: 'horizon-docs-verif-so_long:22.04-amd64', dockerfile: 'scripts/verifier-docs-so_long.Dockerfile', plateforme: 'linux/amd64' },
  fdf: { image: 'horizon-docs-verif-so_long:22.04-amd64', dockerfile: 'scripts/verifier-docs-so_long.Dockerfile', plateforme: 'linux/amd64' },
  'fract-ol': { image: 'horizon-docs-verif-so_long:22.04-amd64', dockerfile: 'scripts/verifier-docs-so_long.Dockerfile', plateforme: 'linux/amd64' },
  philosophers: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  // Conteneur jetable sans réseau ; NET_ADMIN pour ip link/addr/route dans ce conteneur seulement.
  netpractice: { image: 'horizon-docs-verif-netpractice:22.04', dockerfile: 'scripts/verifier-docs-netpractice.Dockerfile', options: ['--network', 'none', '--cap-add', 'NET_ADMIN'] },
  minirt: { image: 'horizon-docs-verif-so_long:22.04-amd64', dockerfile: 'scripts/verifier-docs-so_long.Dockerfile', plateforme: 'linux/amd64' },
  cub3d: { image: 'horizon-docs-verif-so_long:22.04-amd64', dockerfile: 'scripts/verifier-docs-so_long.Dockerfile', plateforme: 'linux/amd64' },
  cpp: { image: 'horizon-docs-verif-libft:22.04-amd64', dockerfile: 'scripts/verifier-docs-libft.Dockerfile', plateforme: 'linux/amd64' },
  inception: { image: 'horizon-docs-verif-inception:12', dockerfile: 'scripts/verifier-docs-inception.Dockerfile', options: ['--network', 'none'] },
  webserv: { image: 'horizon-docs-verif-webserv:22.04', dockerfile: 'scripts/verifier-docs-webserv.Dockerfile', plateforme: 'linux/amd64', options: ['--network', 'none'] },
  ft_irc: { image: 'horizon-docs-verif-ft_irc:22.04', dockerfile: 'scripts/verifier-docs-ft_irc.Dockerfile', plateforme: 'linux/amd64', options: ['--network', 'none'] },
}
const demandes = [...new Set(process.argv.slice(2))]
const inconnus = demandes.filter((d) => !(PROJETS_DOCS as readonly string[]).includes(d))
if (inconnus.length) {
  console.error(`Projet inconnu : ${inconnus.join(', ')}`)
  process.exit(1)
}
const projets = demandes.length ? PROJETS_DOCS.filter((p) => demandes.includes(p)) : [...PROJETS_DOCS]
const enPlateforme = (b: Banc) => (b.plateforme ? ['--platform', b.plateforme] : [])
const enOptions = (b: Banc) => [...enPlateforme(b), ...(b.options ?? [])]
const docker = (args: string[], timeout = 20000) => spawnSync('docker', args, { timeout, encoding: 'utf8' })

if (docker(['info'], 10000).status !== 0) {
  console.error('Docker indisponible : lance Docker Desktop puis relance.')
  process.exit(1)
}
// Une version par image, de la commande qui les distingue.
const versions: Record<ProjetDocs, string> = { minishell: 'bash --version | head -1', libft: 'cc --version | head -1', ft_printf: 'cc --version | head -1', get_next_line: 'cc --version | head -1', born2beroot: 'cat /etc/debian_version', push_swap: 'cc --version | head -1', pipex: 'bash --version | head -1', minitalk: 'cc --version | head -1', so_long: 'cc --version | head -1', fdf: 'cc --version | head -1', 'fract-ol': 'cc --version | head -1', philosophers: 'cc --version | head -1', netpractice: 'ip -V', minirt: 'cc --version | head -1', cub3d: 'cc --version | head -1', cpp: 'c++ --version | head -1', inception: 'nginx -v 2>&1', webserv: 'curl --version | head -1', ft_irc: 'c++ --version | head -1' }
for (const projet of projets) {
  const banc = BANCS[projet]
  if (docker(['image', 'inspect', banc.image]).status !== 0) {
    console.log(`Construction de ${banc.image}...`)
    const b = spawnSync('docker', ['build', ...enPlateforme(banc), '-t', banc.image, '-f', banc.dockerfile, 'scripts'], { stdio: 'inherit' })
    if (b.status !== 0) process.exit(1)
  }
  const v = docker(['run', '--rm', '--init', ...enOptions(banc), banc.image, 'bash', '-c', versions[projet]])
  if (v.error || v.status !== 0 || !v.stdout) {
    console.error(`Docker : impossible de lancer ${banc.image} (${v.error?.message ?? v.stderr ?? 'statut ' + v.status}).`)
    process.exit(1)
  }
  console.log(`${projet} : ${v.stdout.split('\n')[0]}${projet === 'minishell' ? ' (mode --posix)' : ''}`)
}
console.log()

const predictions = (blocs: Bloc[]): Prediction[] =>
  blocs.flatMap((b) => (b.type === 'prediction' ? [b] : b.type === 'etapes' ? b.etapes.flatMap((e) => (e.prediction ? [e.prediction] : [])) : []))

let total = 0
let echecs = 0
const manuelles: string[] = []
for (const projet of projets) {
  for (const { slug, disponible } of projetDocs(projet)?.concepts ?? []) {
    const page = disponible ? pageDocs(projet, slug) : null
    if (!page) continue
    for (const p of [...predictions(page.comprendre), ...predictions(page.essaie)]) {
      if (!p.verif) {
        manuelles.push(`${slug} ${p.id} : ${p.noteVerif ?? '(pas de note)'}`)
        continue
      }
      total++
      const r = spawnSync('docker', ['run', '--rm', '--init', ...enOptions(BANCS[projet]), BANCS[projet].image, 'bash', '--posix', '-c', p.verif.commande], { timeout: 20000, encoding: 'utf8' })
      const sortie = (r.stdout ?? '') + (r.stderr ?? '')
      let cause: string | null = null // non nul = echec explicite, jamais un test de regex
      if (r.error) cause = (r.error as NodeJS.ErrnoException).code === 'ETIMEDOUT' ? 'timeout 20 s' : `docker : ${r.error.message}`
      else if (r.status === null) cause = `tue par le signal ${r.signal}`
      else
        try {
          if (!new RegExp(p.verif.attendu, 'm').test(sortie)) cause = 'sortie ne correspond pas a attendu'
        } catch (e) {
          cause = `attendu invalide : ${(e as Error).message}`
        }
      if (cause) echecs++
      console.log(`${cause ? 'ÉCHEC' : 'OK'} ${slug} ${p.id} (exit ${r.status ?? '-'})${cause ? ` : ${cause}` : ''}\n  $ ${p.verif.commande}\n${sortie.trimEnd().replace(/^/gm, '  | ')}\n`)
    }
  }
}
console.log(`Vérifiées à la main (verif: null) :\n${manuelles.map((m) => `  - ${m}`).join('\n') || '  (aucune)'}\n`)
if (total === 0) {
  console.error('Aucune verification executee : rien a verifier.')
  process.exit(1)
}
console.log(`${total - echecs}/${total} OK`)
process.exit(echecs ? 1 : 0)
