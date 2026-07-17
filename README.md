# ⚽ VirtuaBet

**VirtuaBet** est un site de paris sportifs **100 % virtuels** entre amis, sur la
**Ligue 1**. Chaque joueur reçoit 1 000 VirtuaCoins (VC) à l'inscription, compose des paris
**simples** ou des **combinés**, et se mesure à ses amis sur un podium.
**Aucun argent réel n'est en jeu.**

Le jeu est **multijoueur en réseau local** : un petit serveur tourne sur une machine, et
tout le monde s'y connecte depuis son navigateur, sur le même Wi-Fi.

## Fonctionnalités

- 🔐 **Comptes réels partagés** entre appareils (serveur + base SQLite), mots de passe
  hachés (bcrypt), session par cookie.
- 🏟️ **Matchs réels de Ligue 1** via [football-data.org](https://www.football-data.org/)
  (avec un seed de repli quand aucune clé n'est configurée).
- 🎯 **Marchés variés** : résultat (1 N 2), double chance, plus/moins de 2,5 buts, les deux
  équipes marquent, **buteur**.
- 🧾 **Coupon (bet slip)** : paris **simples** et **combinés** (cotes multipliées, toutes
  les jambes doivent gagner).
- 💰 **Solde en temps réel** dans la barre de navigation, mis à jour après chaque pari et
  après le règlement des matchs.
- 👥 **Amis & podium** : recherche, demandes (envoyées/reçues), classement entre amis.
- ⚖️ **Règlement automatique** des paris contre les vrais résultats des matchs.

## Démarrage rapide

```bash
npm install

# Développement (front Vite + serveur, rechargement auto) :
npm run dev          # front http://localhost:5173  ·  API http://localhost:3000/api

# OU version « tout-en-un » (le serveur sert le front buildé ET l'API) :
npm run build
npm start            # http://localhost:3000
```

Sans aucune configuration, le site tourne déjà : un **seed d'une journée de Ligue 1**
(matchs à venir et terminés) et des **cotes générées** vous permettent de tout tester
immédiatement.

## Jouer entre amis (même Wi-Fi)

Lancez `npm run build && npm start` sur une machine, puis partagez son **IP locale** :

```
http://<IP-de-la-machine>:3000        ex. http://192.168.1.42:3000
```

Trouvez l'IP avec `ip addr` (Linux/Mac) ou `ipconfig` (Windows). Tout le monde sur le même
Wi-Fi peut se créer un compte et jouer ensemble.

> **Note WSL2 :** sous WSL, l'IP `172.x` est celle du réseau virtuel, pas celle du Wi-Fi.
> Pour un accès depuis d'autres appareils, activez le *mirrored networking* de WSL2
> (Windows 11) ou faites un `netsh interface portproxy` vers le port 3000.

## Configuration (optionnelle) — `server/.env`

Copiez `server/.env.example` en `server/.env` :

| Variable | Rôle | Sans elle |
|---|---|---|
| `PORT` | Port d'écoute | `3000` |
| `FOOTBALL_DATA_TOKEN` | Vrais matchs de Ligue 1 ([clé gratuite](https://www.football-data.org/client/register)) | seed de matchs réels |
| `ODDS_API_KEY` | Vraies cotes 1X2 de bookmakers ([odds-api.io](https://odds-api.io)) | cotes générées |
| `ALLOW_DEV_SETTLE` | Active un endpoint de démo pour clôturer un match à la main | désactivé |

Les **cotes sont toujours complètes** : le générateur maison (`server/odds.js`) produit
tous les marchés (y compris buteur, que les APIs gratuites ne fournissent pas). Une clé
odds-api.io ne fait que **surcharger** le 1 N 2 avec de vraies cotes de bookmakers.

## Comment sont réglés les paris

Le serveur ingère les résultats des matchs terminés et règle chaque jambe :
1 N 2 et double chance depuis le score, plus/moins et « les deux marquent » depuis le total
de buts, **buteur** depuis la liste des buteurs. Un combiné gagne si **toutes** ses jambes
gagnent. Une jambe dont le résultat est indéterminable (ex. buteurs non communiqués par le
tier gratuit de football-data) est **remboursée**.

En démo, activez `ALLOW_DEV_SETTLE=1` pour clôturer un match avec le résultat de votre
choix (`POST /api/matches/:id/finish`) et voir le règlement en direct.

## Structure du projet

```
server/                 # Backend (Node + Express + SQLite intégré à Node)
├── index.js            # Serveur : API /api + front buildé, sur le même port
├── db.js               # Schéma et accès SQLite
├── auth.js             # Sessions (cookie) + bcrypt
├── routes/             # auth, profil, amis, matchs, paris
├── markets.js          # Cotes & règlement des marchés (source unique)
├── odds.js             # Générateur de cotes (modèle de Poisson)
├── oddsApi.js          # Overlay optionnel odds-api.io
├── football.js         # Client football-data.org
├── ingest.js           # Ingestion des matchs + seed de repli
├── settle.js           # Règlement des paris et combinés
└── *.test.js           # Tests Vitest (cotes, règlement)

src/                    # Frontend (React + TypeScript + Vite)
├── api/                # Contrat (interface.ts) + client HTTP (http.ts)
├── context/            # Auth, Toast, BetSlip (coupon)
├── components/         # MatchCard, BetSlip, OddsButton, Flag, Podium…
├── pages/              # Accueil, détail match, mes paris, amis, profil…
├── types.ts            # Types partagés = contrat de données du serveur
└── styles/global.css   # Thème sombre
```

## Scripts

```bash
npm run dev         # front + serveur en développement
npm start           # serveur seul (sert dist/ + API) — après npm run build
npm run build       # vérification TypeScript + build de production
npm test            # tests Vitest (cotes, règlement des marchés)
npm run typecheck   # tsc --noEmit
```

## Stack technique

- **Front** : [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
  (strict) + [Vite](https://vite.dev/) + [React Router 7](https://reactrouter.com/), CSS vanilla.
- **Back** : [Express 5](https://expressjs.com/) + SQLite (`node:sqlite`, intégré à
  Node 22) + bcryptjs.

---

*VirtuaBet est un jeu entre amis : les VirtuaCoins n'ont aucune valeur monétaire.*
