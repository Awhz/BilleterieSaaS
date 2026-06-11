# GTS.VISION SaaS POC

Ce projet est une version **SaaS Web (Proof of Concept)** inspirée de la solution de billetterie et caisse **GTS.VISION.CORE**.
Le POC implémente l'authentification sécurisée, un tableau de bord analytique, le paramétrage (CRUD) des familles de produits et des produits, ainsi qu'une interface de caisse POS interactive avec calculs HT/TTC et validation de vente.

---

## ⚡ Stack Technique

*   **Frontend** : React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Canvas-Confetti.
*   **Backend** : Node.js, Express, TypeScript, Zod validations, JWT Auth.
*   **Base de données & ORM** : SQLite + Prisma ORM.

---

## 📁 Structure du Projet

```text
gts-vision-saas-poc/
├── backend/                  # API Rest Express & TypeScript
│   ├── prisma/               # Schéma Prisma & Script de Seeding
│   │   ├── schema.prisma     # Modèle SQLite
│   │   └── seed.ts           # Utilisateur démo, familles, produits
│   └── src/                  # Contrôleurs, middleware auth et routes
├── frontend/                 # Application Single Page React + Vite
│   ├── src/
│   │   ├── components/       # Layout, Navigation Sidebar
│   │   ├── contexts/         # Session Authentification
│   │   ├── pages/            # Login, Dashboard, CRUDs, Caisse POS
│   │   └── services/         # Client d'API HTTP (Fetch)
│   └── index.html
└── package.json              # Scripts d'orchestration monorepo
```

---

## 🚀 Installation et Lancement

### 1. Prérequis
Assurez-vous d'avoir [Node.js](https://nodejs.org/) (version 18+) installé sur votre machine.

### 2. Cloner et Installer les dépendances
À la racine du projet (`c:\Source\VisionSaaS`), exécutez la commande suivante pour installer les modules du frontend et du backend :
```bash
npm run install:all
```

### 3. Initialiser la Base de Données
Pour générer le client Prisma, créer le fichier SQLite (`dev.db`) et injecter les données de test :
```bash
# Se placer dans le dossier backend
cd backend

# Synchroniser le schéma Prisma et créer la base de données
npx prisma db push

# Injecter les données de démo (seeding)
npm run prisma:seed
```

### 4. Lancer le projet localement
Vous devez lancer le serveur backend **et** le serveur de développement frontend. Il est recommandé de les exécuter dans deux onglets de terminaux distincts :

*   **Terminal 1 : Serveur Backend** (tourne sur [http://localhost:5050](http://localhost:5050))
    ```bash
    npm run dev:backend
    ```
*   **Terminal 2 : Client Frontend** (tourne sur [http://localhost:3000](http://localhost:3000))
    ```bash
    npm run dev:frontend
    ```

---

## 🔐 Identifiants de Connexion Démo

Une fois l'application ouverte sur `http://localhost:3000`, connectez-vous avec :

*   **Email** : `admin@gtsvision.com`
*   **Mot de passe** : `admin123`

---

## 🌟 Fonctionnalités du POC

1.  **Dashboard** :
    *   Statistiques globales : chiffre d'affaires, transactions, produits actifs, familles.
    *   Historique détaillé des 50 dernières transactions avec détail des lignes d'articles vendus.
2.  **Paramétrage** :
    *   **Familles de produits** : Ajout, modification, activation/désactivation, et suppression (protégée contre les suppressions d'éléments liés).
    *   **Produits** : Ajout, modification, prix TTC, association de famille, statut actif/inactif, suppression.
3.  **Caisse POS** :
    *   Sélection des produits par filtres de familles (onglets dynamiques).
    *   Ajout rapide au panier, modification incrémentale des quantités, suppression de lignes.
    *   Calculs en temps réel (Total HT, TVA 20%, Total TTC).
    *   Enregistrement transactionnel de la vente avec effet visuel premium de succès (confettis).
4.  **SaaS-Ready (Multi-tenancy)** :
    *   Les modèles de base de données intègrent un champ `tenantId`.
    *   Les requêtes d'API et requêtes de base de données du backend filtrent automatiquement les données en fonction du `tenantId` encodé dans le token JWT de l'utilisateur connecté.
