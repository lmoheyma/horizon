// npm run token : autorise l'app OAuth dans le navigateur et ecrit l'access token
// du visiteur (2 h) dans .env. N'affiche jamais le token.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { lireConfig } from '../src/server/config.js'
import { ecrireVariableEnv } from './jeton-visiteur.js'

const { FT_UID, FT_SECRET } = process.env
if (!FT_UID || !FT_SECRET) {
  console.error('FT_UID et FT_SECRET manquants dans .env.')
  process.exit(1)
}
const config = lireConfig(process.env)
const port = Number(process.env.TOKEN_PORT ?? 8777)
const redirectUri = `http://localhost:${port}/callback`
const state = randomBytes(16).toString('hex')
const url = `${config.ftApiBase}/oauth/authorize?${new URLSearchParams({
  client_id: FT_UID, redirect_uri: redirectUri, response_type: 'code', scope: 'public', state,
})}`

const serveur = createServer(async (req, res) => {
  const u = new URL(req.url ?? '/', `http://localhost:${port}`)
  if (u.pathname !== '/callback') return void res.writeHead(404).end()
  const code = u.searchParams.get('code')
  if (u.searchParams.get('state') !== state || !code) return void res.writeHead(400).end('state ou code invalide')
  // Une erreur reseau ne doit pas faire tomber le processus avec l'onglet en attente.
  const rep = await fetch(`${config.ftApiBase}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': config.userAgent },
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: FT_UID, client_secret: FT_SECRET, code, redirect_uri: redirectUri }),
  }).catch((e: unknown) => {
    console.error(`Echange du code impossible : ${e instanceof Error ? e.name : 'erreur'}.`)
    return null
  })
  const jeton = rep ? ((await rep.json().catch(() => ({}))) as { access_token?: string }) : {}
  if (!rep || !rep.ok || !jeton.access_token) {
    res.writeHead(502).end('echange refuse')
    if (rep) console.error(`Echange du code refuse (HTTP ${rep.status}).`)
  } else {
    ecrireVariableEnv(join(process.cwd(), '.env'), 'FT_VISITOR_ACCESS_TOKEN', jeton.access_token)
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end('<p>Jeton enregistré, tu peux fermer cet onglet.</p>')
    console.log('FT_VISITOR_ACCESS_TOKEN écrit dans .env (valable 2 h).')
  }
  serveur.close()
  serveur.closeAllConnections()
})
serveur.listen(port, '127.0.0.1', () => {
  console.log(`Ouvre cette URL dans ton navigateur : ${url}`)
  spawn('open', [url], { stdio: 'ignore' }).on('error', () => {})
})
