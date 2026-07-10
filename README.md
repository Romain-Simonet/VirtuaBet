# ⚽ VirtuaBet

**VirtuaBet** est un site de paris sportifs **100 % virtuels** entre amis, centré sur la
Ligue 1. Chaque joueur reçoit 1 000 VirtuaCoins (VC) à l'inscription, parie sur le
résultat des matchs ou sur les buteurs, et se mesure à ses amis sur un podium.
**Aucun argent réel n'est en jeu.**

## Fonctionnalités

- 🔐 **Comptes utilisateurs** : inscription, connexion (pseudo ou email), session persistante.
- 👤 **Gestion de profil** : pseudo, email, avatar, mot de passe, statistiques personnelles.
- 💰 **Solde en temps réel** : affiché en permanence dans la barre de navigation, mis à jour
  instantanément après chaque pari et rafraîchi régulièrement depuis le serveur.
- 🏟️ **Page principale des matchs** : affiches des matchs (images que vous ajoutez), cotes
  1 N 2, matchs à venir / terminés.
- 🎯 **Paris** : résultat du match (1 N 2) et buteur du match, avec gain potentiel calculé,
  historique complet des paris.
- 👥 **Amis** : recherche de joueurs, demandes d'ami (envoi / acceptation / refus),
  suppression.
- 🏆 **Podium entre amis** : classement en direct de votre groupe, avec podium visuel
  or / argent / bronze.

## Démarrage rapide

```bash
npm install
npm run dev        # http://localhost:5173
```

À ce stade, le site tourne en **mode démo** (badge « DÉMO » dans la barre de navigation) :
toutes les données (comptes, paris, amis, matchs d'exemple) sont stockées dans le
localStorage du navigateur. Aucun serveur n'est nécessaire pour développer l'interface.

Astuce démo : trois joueurs fictifs — **Léa**, **Maxime** et **Sofiane** — existent déjà.
Cherchez-les dans l'onglet *Amis* pour remplir votre podium (ils acceptent
automatiquement). Léa vous envoie même une demande d'ami à l'inscription. Sur la page
*Mes paris*, le bouton « Simuler le résultat » permet de voir le solde évoluer en temps réel.

```bash
npm run build      # vérification TypeScript + build de production dans dist/
npm run preview    # prévisualisation du build
```

## Brancher votre base de données (votre backend)

Le frontend ne parle jamais directement à une base de données : il passe par la couche
`src/api/`. Deux implémentations du même contrat (`src/api/interface.ts`) :

- `src/api/mock/` — le mode démo décrit ci-dessus ;
- `src/api/http.ts` — un client REST prêt à l'emploi pour **votre** backend.

Pour basculer sur votre backend, créez un fichier `.env` (voir `.env.example`) :

```
VITE_API_URL=http://localhost:3000/api
```

C'est tout : aucun autre changement de code n'est nécessaire côté frontend.

### Contrat d'API attendu

Le client envoie/reçoit du JSON. L'authentification repose sur un **cookie de session**
(`credentials: 'include'`) : configurez CORS avec `Access-Control-Allow-Credentials: true`.
En cas d'erreur, renvoyez un statut HTTP approprié et un corps `{ "message": "…" }` —
ce message est affiché tel quel à l'utilisateur.

| Méthode | Endpoint | Corps de requête | Réponse |
|---|---|---|---|
| POST | `/auth/register` | `{ pseudo, email, password }` | `User` |
| POST | `/auth/login` | `{ identifier, password }` (pseudo **ou** email) | `User` |
| POST | `/auth/logout` | — | `204` |
| GET | `/auth/me` | — | `User`, ou `401` si déconnecté |
| PATCH | `/users/me` | `{ pseudo?, email?, avatar? }` | `User` |
| POST | `/users/me/password` | `{ currentPassword, newPassword }` | `204` |
| GET | `/users/me/balance` | — | `{ balance: number }` |
| GET | `/matches` | — | `Match[]` |
| GET | `/matches/:id` | — | `Match`, ou `404` |
| POST | `/bets` | `{ matchId, type, selection, stake }` | `Bet` |
| GET | `/bets` | — | `Bet[]` (paris de l'utilisateur connecté) |
| GET | `/users/search?q=…` | — | `PublicUser[]` |
| GET | `/friends` | — | `PublicUser[]` |
| GET | `/friends/requests` | — | `FriendRequest[]` (demandes reçues) |
| POST | `/friends/requests` | `{ userId }` | `204` |
| POST | `/friends/requests/:id/respond` | `{ accept: boolean }` | `204` |
| DELETE | `/friends/:id` | — | `204` |
| GET | `/friends/leaderboard` | — | `PublicUser[]` (vous + vos amis, triés par solde) |

La forme exacte des objets (`User`, `Match`, `Bet`, `PublicUser`, `FriendRequest`…) est
définie et commentée dans **`src/types.ts`** — c'est la référence à suivre côté backend.

Points importants à implémenter côté serveur :

- **Les cotes font foi côté serveur.** Le client n'envoie que `matchId`, `type`,
  `selection` et `stake` ; c'est le serveur qui retrouve la cote, calcule `potentialWin`,
  vérifie le solde et débite la mise (le mock fait exactement cela, servez-vous-en de
  modèle : `src/api/mock/index.ts`).
- **Règlement des paris** : après un match, votre backend règle les paris (`won` / `lost`),
  crédite les gains et met à jour les statistiques. Le frontend sonde le solde toutes les
  15 secondes (`src/context/AuthContext.tsx`), les gains apparaissent donc automatiquement.
- **Mots de passe** : hachage robuste côté serveur (bcrypt, argon2…). Le petit SHA-256 du
  mode démo n'est qu'un artifice de démonstration dans le navigateur.

### Brancher votre API Ligue 1

Votre backend consomme votre API de matchs (calendrier, cotes, buteurs) et l'expose au
frontend via `GET /matches` et `GET /matches/:id`, au format `Match` de `src/types.ts` :

- `players` : les buteurs potentiels sur lesquels on peut parier, avec leur cote
  (`scorerOdds`) ;
- `scorers` : les buteurs réels une fois le match terminé (utilisés pour l'affichage et,
  côté serveur, pour régler les paris « buteur ») ;
- `status` : `scheduled` (paris ouverts) → `live` → `finished` (paris fermés).

Les matchs d'exemple de `src/api/mock/seed.ts` montrent la forme exacte attendue.

## Ajouter les images des matchs

Déposez vos affiches dans **`public/images/matches/`** (voir le README de ce dossier) et
renseignez le champ `image` de chaque match, ex. `/images/matches/psg-om.jpg`.
Si une image manque, le site affiche un visuel de repli propre avec les noms des équipes.

## Structure du projet

```
src/
├── api/
│   ├── interface.ts      # Contrat de l'API (la référence)
│   ├── index.ts          # Sélection mock ↔ backend selon VITE_API_URL
│   ├── http.ts           # Client REST vers votre backend
│   └── mock/             # Mode démo (localStorage) + données d'exemple
├── components/           # Navbar, cartes de match, modale de pari, podium…
├── context/              # AuthContext (session + solde temps réel), ToastContext
├── pages/                # Accueil, détail match, mes paris, amis, profil, connexion…
├── styles/global.css     # Thème sombre « stade de nuit »
├── types.ts              # Types partagés = contrat de données du backend
└── utils/format.ts       # Formats français (montants, cotes, dates)
```

## Stack technique

- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (mode strict)
- [Vite](https://vite.dev/) (dev server + build)
- [React Router 7](https://reactrouter.com/) (navigation)
- CSS vanilla (aucune dépendance UI — léger et facile à personnaliser)

---

*VirtuaBet est un jeu entre amis : les VirtuaCoins n'ont aucune valeur monétaire.*
