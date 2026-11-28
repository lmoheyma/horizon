import type { ReactNode } from 'react'
import { Marque } from '../composants/Marque'

// Page publique : lisible avant de donner son accès 42, et après. Chaque phrase décrit ce que
// fait le code : toute modification du cookie (src/server/session.ts), du cache, des journaux
// ou du stockage navigateur doit être reportée ici.
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

export function Confidentialite() {
  return (
    <main id="contenu-principal" className="mx-auto flex max-w-180 flex-col gap-10 px-6 py-10 lg:py-16">
      <a href="/" className={`self-start rounded-sm hover:opacity-90 ${focus}`} aria-label="Horizon, accueil">
        <Marque />
      </a>
      <div className="flex flex-col gap-3">
        <h1 className="titre-point font-titre text-[36px] leading-[40px] font-extrabold tracking-[-0.045em] text-balance lowercase text-bone">Confidentialité</h1>
        <p className="text-[16px] leading-[25px] text-mist">
          Horizon lit tes données sur l’intra 42, en lecture seule, pour te les montrer. Il ne les écrit sur aucun disque et
          n’a pas de base de données. Voici, point par point, ce qui est lu, ce qui reste et pendant combien de temps.
        </p>
      </div>

      <Section titre="Ce qu’Horizon lit">
        <p>
          Quand tu te connectes, tu autorises Horizon à interroger l’API de 42 sous ton propre accès, en lecture seule. Il
          lit ton profil (login, identifiant 42, photo, campus principal, cursus et level, projets et notes), tes
          corrections à venir (avec le login des autres participants), tes sessions de connexion au cluster sur les
          35&nbsp;derniers jours, les événements auxquels tu as participé, et le catalogue des projets du cursus.
        </p>
        <p>
          Dans l’onglet Cluster, Horizon lit également les présences actives sur ton campus (login, photo, poste et heure
          de connexion) ainsi que le statut des étudiants présents sur ton projet en cours (en cours ou validé), exactement
          comme l’intra 42 les montre à tout étudiant connecté.
        </p>
        <p>
          L’API renvoie davantage, par exemple ton adresse électronique ou ton nom&nbsp;: ces champs sont écartés dès la lecture
          de la réponse, sans être utilisés.
        </p>
      </Section>

      <Section titre="Ce qui reste, et combien de temps">
        <Point titre="Un cookie de session chiffré, dans ton navigateur : 2 heures.">
          Il contient ton jeton d’accès à l’API de 42 et son jeton de renouvellement, ton login, ton identifiant 42, ton
          campus principal, l’adresse de ta photo, un identifiant de session tiré au hasard et l’heure de ta connexion.
          Il est chiffré, illisible par le JavaScript de la page, envoyé seulement en HTTPS, et il n’est jamais copié sur
          le serveur. Il se renouvelle tant que tu utilises Horizon, 7&nbsp;jours au plus&nbsp;: il faut ensuite te
          reconnecter. Pendant la connexion, un second cookie, valable
          10&nbsp;minutes, sert à vérifier que la réponse de 42 correspond bien à ta demande.
        </Point>
        <Point titre="Un cache en mémoire vive, sur le serveur : 60 secondes.">
          Il évite d’interroger l’API de 42 à chaque clic. Tes données personnelles et les présences en direct du campus y
          sont effacées 60&nbsp;secondes après leur lecture. Le catalogue des projets du cursus, le même pour tout le monde,
          peut y rester plus longtemps si l’API de 42 est indisponible, pour que l’affichage continue. Le cache est plafonné
          à 512 entrées, n’est jamais écrit sur disque et disparaît au redémarrage du serveur.
        </Point>
        <Point titre="Des journaux techniques, sur le serveur : 7 jours.">
          À chaque connexion et déconnexion, un pseudonyme de ton login (une empreinte qu’on ne peut pas inverser sans le
          secret du serveur) et l’heure. Pour chaque page servie, le modèle de son adresse (par exemple «&nbsp;<span translate="no">/api/docs/:projet</span>&nbsp;»,
          jamais l’adresse réelle), son code de réponse et sa durée&nbsp;; de même pour chaque requête faite à l’API de 42.
          Ni ton adresse IP, ni ton login en clair. Ces journaux servent uniquement à repérer les pannes et les lenteurs.
        </Point>
        <Point titre="Le journal d’erreurs du serveur web : 14 jours.">
          Le serveur web qui reçoit les connexions note ses propres erreurs, par exemple une requête refusée parce que
          trop de connexions arrivent de la même adresse. Ces lignes contiennent l’adresse IP en cause.
        </Point>
        <Point titre="Dans ton navigateur seulement : tant que tu ne l’effaces pas.">
          Ta progression dans Comprendre (pages lues, concepts compris), ton objectif RNCP et ton plan de projets sont
          gardés dans le stockage local de ton navigateur. Ils ne sont jamais envoyés au serveur. Effacer les données du
          site dans ton navigateur les supprime.
        </Point>
      </Section>

      <Section titre="Ce qu’Horizon ne fait pas">
        <p>
          Horizon ne charge aucun tracker ni outil de mesure d’audience. La politique de sécurité du site n’autorise que
          ses propres scripts&nbsp;: en ajouter un serait une modification visible du code. Les photos de profil de l’intra 42
          sont relayées à la volée avec ton jeton 42 sans être conservées sur le serveur. Aucune donnée n’est vendue, cédée ni
          transmise à un tiers. Le site est hébergé sur un serveur loué chez DigitalOcean, situé à Francfort
          (Allemagne), dans l’Union européenne.
        </p>
      </Section>

      <Section titre="Pourquoi">
        <p>
          Pour t’expliquer les concepts de tes projets, suivre ta progression, trouver des pairs au cluster et planifier
          ton titre RNCP. Aucun autre usage.
        </p>
      </Section>

      <Section titre="Tes droits">
        <p>
          Te déconnecter supprime le cookie de session, le rend inutilisable même si une copie en existait, et demande à 42
          de révoquer tes jetons&nbsp;: il ne reste alors plus rien te concernant sur le serveur, hormis l’identifiant
          aléatoire de la session fermée, gardé 7&nbsp;jours pour la refuser, et les journaux décrits plus haut, effacés
          dans les délais indiqués.
          Tu peux aussi retirer l’accès d’Horizon depuis{' '}
          <a
            href="https://profile.intra.42.fr/oauth/applications"
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-sm text-bone underline underline-offset-2 hover:text-ember ${focus}`}
          >
            tes applications autorisées sur l’intra
          </a>
          .
        </p>
        <p>
          Les données affichées viennent de l’intra 42&nbsp;: pour les corriger, c’est auprès de 42. Horizon ne fait que les
          lire.
        </p>
      </Section>

      <Section titre="Contact">
        <p>
          Pour toute question sur tes données ou pour signaler un problème&nbsp;:{' '}
          <a href="mailto:lmoheyma@student.42.fr" className={`rounded-sm text-bone underline underline-offset-2 hover:text-ember ${focus}`}>
            lmoheyma@student.42.fr
          </a>
          .
        </p>
      </Section>

      <a href="/" className={`self-start rounded-sm text-body text-bone hover:underline ${focus}`}>
        ← Retour à Horizon
      </a>
    </main>
  )
}

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-body leading-[24px] text-mist">
      <h2 className="font-display text-[20px] font-semibold text-balance text-bone">{titre}</h2>
      {children}
    </section>
  )
}

function Point({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-l border-rule pl-4">
      <h3 className="text-[15px] font-medium text-bone">{titre}</h3>
      <p>{children}</p>
    </div>
  )
}
