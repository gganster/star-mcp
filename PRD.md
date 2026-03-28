# Product Requirements Document: star-mcp

## Product Vision

**Problem Statement**
Il n'existe aucun MCP server permettant aux assistants IA d'accéder aux horaires de bus en temps réel du réseau STAR (Rennes Métropole). Les utilisateurs d'IA à Rennes ne peuvent pas demander simplement "à quelle heure est le prochain bus ?" à leur assistant.

**Solution**
star-mcp est un MCP server open-source (non-profit) connecté à l'API publique STAR, exposant des tools permettant aux assistants IA de consulter les horaires et passages de bus en temps réel sur le réseau STAR.

**Success Criteria**
- Nombre de requêtes traitées par le MCP server (tracking volumétrie)
- Temps de réponse < 2s pour une requête de prochain passage
- Le server est installable et fonctionnel en < 5 minutes

## Target Users

### Primary Persona: Alex, étudiant tech-enthusiast
- **Role**: Étudiant à Rennes, early adopter IA, utilisateur quotidien du réseau STAR
- **Pain Points**:
  - Doit ouvrir l'app STAR ou le site web pour consulter les horaires
  - Ne peut pas demander les horaires à son assistant IA (Claude, ChatGPT)
  - Perd du temps à chercher les infos de transport dans une interface séparée
- **Motivations**: Veut tout centraliser dans son assistant IA, gagner du temps
- **Goals**: Obtenir instantanément le prochain bus à son arrêt depuis une conversation IA

## Core Features (MVP)

### Must-Have Features

#### 1. Prochain bus à un arrêt
**Description**: L'utilisateur demande à son assistant IA les prochains passages de bus à un arrêt donné. Le MCP server interroge l'API STAR en temps réel et retourne les prochains passages avec ligne, direction et horaire.
**User Value**: Obtenir les horaires sans quitter la conversation IA
**Success Metric**: Requêtes réussies / requêtes totales (taux de succès > 95%)

#### 2. Recherche d'arrêt
**Description**: Permet de rechercher un arrêt par nom (recherche partielle/fuzzy) pour obtenir son identifiant. Nécessaire car l'utilisateur ne connaît pas forcément le nom exact de l'arrêt.
**User Value**: Trouver facilement un arrêt sans connaître son identifiant technique
**Success Metric**: L'utilisateur trouve son arrêt en une seule requête dans > 80% des cas

### Should-Have Features (Post-MVP)
- **Itinéraire A → B**: Calculer un trajet entre deux points avec correspondances
- **Info perturbations**: Consulter les perturbations en cours sur le réseau (travaux, déviations, grèves)
- **Lignes et parcours**: Lister les lignes disponibles et leurs parcours

## User Flows

### Primary User Journey
1. L'utilisateur configure le MCP server dans son client IA (Claude Desktop, etc.)
2. L'utilisateur demande : "C'est quoi le prochain bus à République ?"
3. Le MCP server recherche l'arrêt "République" via l'API STAR
4. Le MCP server récupère les prochains passages en temps réel
5. L'assistant IA présente les résultats : ligne, direction, horaire estimé

## Technical Constraints

- **Stack**: TypeScript, TanStack Start (architecture inspirée de [jherr/ts-mcp](https://github.com/jherr/ts-mcp))
- **API**: API publique STAR (Rennes Métropole) — clé API disponible, documentation sous la main
- **Protocole**: MCP (Model Context Protocol) — tools exposés via JSON-RPC
- **Accès**: Anonyme, aucune authentification utilisateur
- **Licence**: MIT

## Out of Scope (v1)

Explicitly NOT building in MVP:
- Authentification utilisateur (jamais prévu, accès anonyme)
- Système de favoris / préférences
- Notifications push
- Interface web / frontend (MCP server uniquement)
- Calcul d'itinéraire A → B
- Info perturbations
- Support de réseaux de transport hors STAR

## Success Metrics

**Primary Metrics**:
- Nombre de requêtes traitées par jour/semaine
- Taux de succès des requêtes (> 95%)

**Secondary Metrics**:
- Temps de réponse moyen (cible < 2s)
- Nombre d'installations / stars GitHub

## Timeline & Milestones
- **MVP Completion**: 2 jours (d'ici le 2026-03-30)
- **Features**: Tool "prochain bus" + Tool "recherche arrêt"
- **Post-MVP**: Itinéraire, perturbations, lignes
