# Exemple de fichier Google Sheets pour l'importation d'équipements

Ce document présente la structure attendue pour importer des équipements de chauffage depuis Google Sheets.

## Format du fichier

Le fichier Google Sheets doit contenir **une ligne d'en-tête** avec les noms de colonnes, suivie des lignes de données.

## Colonnes supportées

### Colonnes obligatoires

| Nom de la colonne | Description | Exemple |
|-------------------|-------------|---------|
| **Modèle** ou **Model** | Nom du modèle (obligatoire) | `Altherma 3 H HT` |
| **Marque** ou **Brand** | Nom de la marque | `Daikin` |
| **Type** ou **Type d'équipement** | Type d'équipement | `PAC Air/Eau` |

### Colonnes optionnelles - Performance

| Nom de la colonne | Description | Format | Exemple |
|-------------------|-------------|--------|---------|
| **ETAS** ou **Efficacité ETAS** | Efficacité énergétique saisonnière | Nombre (%) | `170` |
| **COP** | Coefficient de performance | Nombre décimal | `4.2` |
| **SEER** | Coefficient d'efficacité frigorifique | Nombre décimal | `7.8` |
| **SCOP** | Coefficient de performance saisonnier | Nombre décimal | `4.5` |

### Colonnes optionnelles - Puissance

| Nom de la colonne | Description | Format | Exemple |
|-------------------|-------------|--------|---------|
| **Puissance min** ou **Power min** | Puissance minimale | Nombre (kW) | `5` |
| **Puissance max** ou **Power max** | Puissance maximale | Nombre (kW) | `16` |
| **Puissance** | Si une seule valeur (min=max) | Nombre (kW) | `12` |

### Colonnes optionnelles - Prix

| Nom de la colonne | Description | Format | Exemple |
|-------------------|-------------|--------|---------|
| **Prix min** ou **Price min** | Prix minimum | Nombre (€) | `8500` |
| **Prix max** ou **Price max** | Prix maximum | Nombre (€) | `12000` |
| **Prix** | Si un seul prix (min=max) | Nombre (€) | `9500` |

### Colonnes optionnelles - Caractéristiques techniques

| Nom de la colonne | Description | Format | Exemple |
|-------------------|-------------|--------|---------|
| **Installation** ou **Type d'installation** | Type d'installation | Texte | `Sol` ou `Mural` |
| **Combustible** ou **Fuel type** | Type de combustible | Texte | `Électricité` ou `Gaz` |
| **Température min** | Température minimale de fonctionnement | Nombre (°C) | `-20` |
| **Température max** | Température maximale de fonctionnement | Nombre (°C) | `70` |
| **Poids** | Poids de l'équipement | Nombre (kg) | `185` |
| **Niveau sonore** | Niveau sonore | Nombre (dB) | `42` |

### Colonnes optionnelles - Informations complémentaires

| Nom de la colonne | Description | Format | Exemple |
|-------------------|-------------|--------|---------|
| **Description** | Description détaillée | Texte libre | `PAC haute température pour rénovation` |
| **MaPrimeRénov** | Éligibilité MaPrimeRénov' | `oui`/`non` ou `true`/`false` | `oui` |
| **Étoiles Flamme Verte** | Nombre d'étoiles (bois) | Nombre (1-7) | `7` |
| **Certifications** | Certifications (séparées par virgule) | Texte | `NF PAC, QualiPAC, Eurovent` |
| **Fiche technique** | URL de la fiche technique | URL | `https://exemple.com/fiche.pdf` |
| **Image** ou **Image URL** | URL de l'image du produit | URL | `https://exemple.com/produit.jpg` |

## Exemple de fichier Google Sheets

Voici un exemple concret avec 3 lignes de données :

| Marque | Modèle | Type | ETAS | COP | Puissance min | Puissance max | Prix min | Prix max | Installation | MaPrimeRénov | Certifications |
|--------|--------|------|------|-----|---------------|---------------|----------|----------|--------------|--------------|----------------|
| Daikin | Altherma 3 H HT | PAC Air/Eau | 170 | 4.2 | 6 | 16 | 9500 | 13000 | Sol | oui | NF PAC, QualiPAC |
| Atlantic | Alféa Extensa Duo+ | PAC Air/Eau | 182 | 4.5 | 5 | 11 | 7800 | 10500 | Sol | oui | NF PAC, Eurovent |
| De Dietrich | MCR 24/28 MI Plus | Chaudière gaz | 94 | | 6.9 | 28 | 1500 | 2200 | Mural | non | CE |

## Notes importantes

1. **Noms de colonnes flexibles** : Le système reconnaît automatiquement les variantes en français et anglais (ex: "Marque" ou "Brand")
2. **Ordre des colonnes** : L'ordre n'a pas d'importance
3. **Colonnes vides** : Les colonnes non renseignées sont acceptées
4. **Séparateurs pour certifications** : Utilisez la virgule, point-virgule ou saut de ligne
5. **Valeurs booléennes** : Pour MaPrimeRénov, utilisez : `oui`, `yes`, `true`, `1` ou `éligible`

## Comment utiliser

1. Créez un nouveau Google Sheet
2. Copiez la ligne d'en-tête avec les colonnes dont vous avez besoin
3. Remplissez vos données
4. Partagez le sheet en lecture publique ou avec votre compte
5. Copiez l'URL du Google Sheet
6. Utilisez cette URL dans l'interface admin pour importer les données

## Astuce pour le partage

Pour rendre votre Google Sheet importable :
1. Cliquez sur "Partager" en haut à droite
2. Changez "Accès limité" en "Toute personne disposant du lien"
3. Assurez-vous que le rôle est "Lecteur"
4. Copiez le lien

Vous pouvez maintenant utiliser ce lien dans l'interface d'administration !
