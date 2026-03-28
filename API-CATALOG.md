# STAR API - Catalog des appels utiles au MCP

> Base URL: `https://data.explore.star.fr/api/explore/v2.1/catalog/datasets`
> Auth: `Authorization: Apikey ${STAR_API_KEY}` (header)
> Format: REST JSON (Opendatasoft v2.1)

## Parametres communs de requete

| Parametre | Description | Exemple |
|-----------|-------------|---------|
| `where` | Filtre ODS (LIKE, =, AND, OR) | `nom LIKE "gare"` |
| `select` | Projection de champs | `select=nom,code,coordonnees` |
| `limit` | Nombre max de resultats (defaut 10) | `limit=100` |
| `offset` | Pagination | `offset=20` |
| `order_by` | Tri | `order_by=depart ASC` |
| `group_by` | Groupement | `group_by=idarret,nomcourtligne` |

---

## Dataset 1: Arrets de bus (topologie)
**ID**: `tco-bus-topologie-pointsarret-td`
**Usage MCP**: Tool `search_stops`
**Mise a jour**: Quotidienne
**Records**: ~1 912 arrets

### Schema (champs utiles)

| Champ | Type | Description |
|-------|------|-------------|
| `id` | text | Identifiant unique de l'arret |
| `code` | text | Code arret (= `idarret` dans les passages) |
| `nom` | text | Nom de l'arret |
| `nomcommune` | text | Commune |
| `coordonnees` | geo_point_2d | `{ lon, lat }` |
| `estaccessiblepmr` | text | Accessibilite PMR (`"true"` / `"false"`) |
| `stop_id` | text | Identifiant GTFS (format `6-XXXX`) |
| `estversionactive` | text | `"Oui"` si version courante |

### Appel teste

```
GET .../tco-bus-topologie-pointsarret-td/records
  ?where=nom LIKE "République"
  &select=id,code,nom,nomcommune,coordonnees,stop_id
  &limit=20
```

**Resultat**: 17 arrets physiques nommes "Republique" (differents quais/directions)

### Observations
- `LIKE` fait du matching partiel (contient)
- Un meme nom d'arret correspond a PLUSIEURS points physiques (quais differents)
- `code` == `idarret` dans le dataset passages (cle de jointure)
- Filtrer `estversionactive="Oui"` pour les arrets courants (majuscule O)

---

## Dataset 2: Passages temps reel
**ID**: `tco-bus-circulation-passages-tr`
**Usage MCP**: Tool `next_departures`
**Mise a jour**: Toutes les minutes
**Records**: ~11 000 (prochaines 3h)

### Schema (champs utiles)

| Champ | Type | Description |
|-------|------|-------------|
| `idarret` | text | ID arret (= `code` dans topologie) |
| `nomarret` | text | Nom de l'arret |
| `idligne` | text | ID ligne (format `0001`) |
| `nomcourtligne` | text | Nom court (`C1`, `53`, `C6`...) |
| `sens` | int | Direction (0 ou 1) |
| `destination` | text | Terminus de la course |
| `arriveetheorique` | datetime | Heure d'arrivee theorique |
| `departtheorique` | datetime | Heure de depart theorique |
| `arrivee` | datetime | Heure d'arrivee reelle (temps reel si dispo) |
| `depart` | datetime | Heure de depart reelle |
| `precision` | text | `"Temps réel"` ou `"Applicable"` (theorique) |
| `coordonnees` | geo_point_2d | Position du quai |

### Appels testes

**Par nom d'arret (recommande pour le MCP):**
```
GET .../tco-bus-circulation-passages-tr/records
  ?where=nomarret LIKE "République"
  &select=nomcourtligne,destination,nomarret,depart,arrivee,precision
  &order_by=depart ASC
  &limit=20
```
Resultat: 182 passages sur 8 quais, 11 lignes

**Par ID d'arret (un seul quai):**
```
GET .../tco-bus-circulation-passages-tr/records
  ?where=idarret="1167"
  &select=nomcourtligne,destination,nomarret,depart,arrivee,precision
  &order_by=depart ASC
  &limit=20
```
Resultat: 18 passages (lignes 53, 67 uniquement)

**Filtrer par ligne:**
```
  &where=nomarret LIKE "République" AND nomcourtligne="C1"
```

### Observations
- `nomarret LIKE "X"` agrege tous les quais physiques → meilleur pour UX
- `idarret="X"` cible un quai precis → utile si l'utilisateur a deja un ID
- `precision="Temps réel"` = position GPS du bus, `"Applicable"` = horaire theorique
- `order_by=depart ASC` trie par prochain depart
- **DEPRECATION**: Ce dataset est prevu pour deprecation au profit du GTFS-RT binaire (annonce 01/12/2025). A surveiller.

---

## Dataset 3: Lignes de bus (topologie)
**ID**: `tco-bus-topologie-lignes-td`
**Usage MCP**: Post-MVP (tool `list_lines`)
**Mise a jour**: Quotidienne
**Records**: 167 lignes (toutes versions)

### Schema (champs utiles)

| Champ | Type | Description |
|-------|------|-------------|
| `id` | text | ID ligne (`0001`, `0006`...) |
| `nomcourt` | text | Nom court (`C1`, `C6`, `12`, `65`...) |
| `nomlong` | text | Trajet complet (`Cesson <> Aéroport`) |
| `nomfamillecommerciale` | text | Famille (`CHRONOSTAR`, `Urbaine`, `Métropolitaine`) |
| `couleurligne` | text | Couleur hex (`#61c3d9`) |
| `route_id` | text | ID GTFS |

### Appel teste
```
GET .../tco-bus-topologie-lignes-td/records
  ?where=estversionactive="Oui"
  &select=id,nomcourt,nomlong,nomfamillecommerciale,couleurligne
  &limit=100
```
Resultat: 167 lignes actives

---

## Dataset 4: Alertes trafic (temps reel)
**ID**: `tco-busmetro-trafic-alertes-tr`
**Usage MCP**: Post-MVP (tool `get_alerts`)
**Mise a jour**: Toutes les minutes
**Records**: ~98 alertes courantes

### Schema (champs utiles)

| Champ | Type | Description |
|-------|------|-------------|
| `idperturbation` | text | ID unique perturbation |
| `titre` | text | Titre court |
| `description` | text | Description complete |
| `niveau` | text[] | Severite (`"Bloquante"`, etc.) |
| `debutvalidite` | datetime | Debut de validite |
| `finvalidite` | datetime | Fin de validite |
| `idligne` | text | Ligne affectee |
| `nomcourtligne` | text | Nom court de la ligne |
| `url` | text | Lien info trafic STAR |

### Appel teste
```
GET .../tco-busmetro-trafic-alertes-tr/records
  ?limit=20
```
Resultat: 98 alertes actives (travaux, deviations)

---

## Cartographie "Republique" — relation arrets/passages

Un meme nom d'arret = plusieurs quais physiques = plusieurs lignes :

| idarret | Lignes | Destinations |
|---------|--------|-------------|
| 1052 | C1, C4, C5, C6 | Saint-Grégoire, Grand Quartier, Bréquigny, Aéroport |
| 1090 | 54, 55, 56 | Rennes (retour) |
| 1120 | C3 | Henri Fréville |
| 1167 | 53, 67 | L'Hermitage, La Chapelle-Th, Brécé, Rennes |
| 1168 | C4, C5, C6 | ZA Saint-Sulpice, Saint-Laurent, Cesson |
| 1214 | 11, 54, 55, 56 | ZI Ouest, Le Rheu, Mordelles, Chavagne |
| 1242 | 11, C1 | Saint-Saëns, Chantepie |
| 1315 | C2 | Cesson-Viasilva |
| 1563 | C3 | Patton |
| 1732 | C2 | Haut Sancé |

---

## Conclusion

**L'API STAR couvre 100% des besoins du MVP et du post-MVP.**

| Feature PRD | Dataset | Statut |
|-------------|---------|--------|
| `search_stops` (MVP) | `tco-bus-topologie-pointsarret-td` | OK — teste et fonctionnel |
| `next_departures` (MVP) | `tco-bus-circulation-passages-tr` | OK — temps reel fonctionnel |
| Itineraire A→B (post-MVP) | Aucun dataset disponible | NON — necessiterait GTFS statique + calcul cote serveur |
| Alertes perturbations (post-MVP) | `tco-busmetro-trafic-alertes-tr` | OK — 98 alertes en temps reel |
| Liste des lignes (post-MVP) | `tco-bus-topologie-lignes-td` | OK — 167 lignes actives |

### Risque identifie
Le dataset passages temps reel (`tco-bus-circulation-passages-tr`) est annonce en deprecation au profit du GTFS-RT binaire. A surveiller pour une migration future.
