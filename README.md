# ARIRANG DZ — Voitures coréennes importées en Algérie 🇰🇷 → 🇩🇿

Site web trilingue (**Français / العربية / English**, avec bascule RTL pour l'arabe) pour **ARIRANG DZ**, entreprise spécialisée dans la commercialisation de voitures en provenance de Corée du Sud — **neuves ou d'occasion de moins de 3 ans** — et l'accompagnement complet du client en Algérie :

1. **Proposition du véhicule** (catalogue + sourcing à la demande)
2. **Acquisition** (inspection 200 points en Corée, paiement sécurisé par étapes)
3. **Procédures d'importation / export** (documents, certificat d'origine)
4. **Transport maritime** Busan / Incheon → **Alger, Oran, Annaba, Béjaïa**
5. **Dédouanement** dans les ports algériens (déclaration, conformité, enlèvement)

Inspiré des plateformes coréennes type Autowini : recherche par marque, filtres, prix FOB et prix « rendu port » en DZD/USD, badges (Top vente, Neuf, Premium…).

## Fonctionnalités

- 🌐 **3 langues** (FR / AR / EN) : dictionnaire complet dans `src/data.js`, direction RTL automatique en arabe, langue mémorisée
- 🔎 **Catalogue filtrable** : recherche texte, marque (Hyundai, Kia, Genesis, KGM), état (neuf / occasion < 3 ans), carburant, budget max (slider DZD), tri, favoris (♥, sauvegardés)
- 🚗 **Fiche véhicule** (modale) : caractéristiques, garantie kilométrage vérifié, détail chiffré du prix rendu port (FOB + transport + assurance + frais de port)
- 🧮 **Simulateur de budget** : prix véhicule, taille, port d'arrivée, estimation droits & taxes → total en DZD et USD
- 🛣️ **Processus en 6 étapes**, services, ports algériens desservis, témoignages, FAQ accordéon
- 📩 **Formulaire de devis gratuit** validé, avec référence de demande (sauvegardée localement), bouton WhatsApp flottant
- 📱 Entièrement responsive

> ⚠️ Prix et photos **indicatifs / illustratifs** : les prix « rendu port » sont des estimations hors droits et taxes algériens ; un devis ferme et détaillé est émis sous 24 h avant tout engagement. Avant publication commerciale, remplacez les coordonnées fictives (`+213 555 00 00 00`, `contact@arirang-dz.com`) par les vraies coordonnées d'ARIRANG.

## Démarrage

```bash
npm install
npm run dev      # développement → http://localhost:5173
npm run build    # production → dossier dist/
npm run preview  # prévisualiser le build
```

## Structure

```
src/
  App.jsx       # toute l'interface (header, hero, catalogue, simulateur, formulaire…)
  data.js       # catalogue (13 véhicules), ports, traductions FR/AR/EN
  index.css     # styles (RTL inclus)
public/images/  # photos des véhicules et du port de Busan
index.html      # titre, polices (dont IBM Plex Sans Arabic), favicon
```

## Déploiement GitHub Pages

Le site est configuré avec `base: './'` (chemins relatifs), il peut être hébergé tel quel sur GitHub Pages :

```bash
npm run build
# publiez le contenu de dist/ (branche gh-pages ou réglage Pages « GitHub Actions » / dossier)
```

## Personnalisation rapide

- **Ajouter un véhicule** : ajoutez une entrée dans `CARS` (`src/data.js`) avec photo dans `public/images/`.
- **Traductions** : clés `T.fr / T.en / T.ar` dans `src/data.js`.
- **Coordonnées** : recherchez `555 00 00 00` et `contact@arirang-dz.com` dans `src/App.jsx`.
- **Taux de change indicatif** : `RATE_DZD_PER_USD` dans `src/data.js`.
