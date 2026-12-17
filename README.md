# K-Drama Worlds — Ville Ouverte 3D Interactive

Application web 3D interactive d'exploration en **monde ouvert continu** dans l'univers des K-dramas, construite avec **Vite**, **TypeScript** et **Three.js** (avec post-traitement *UnrealBloomPass*, textures procédurales, eau et ciel dynamiques par shaders, et HUD minimaliste en HTML/CSS pur).

Aucun portail ni écran de chargement : vous vous baladez librement à pied d'un quartier à l'autre et l'ambiance visuelle (ciel, brume, éclairage, reflets de l'eau, particules et bloom) évolue en temps réel.

---

## Démarrage rapide

```bash
npm install
npm run dev
```

Puis ouvrez l'URL affichée par Vite (`http://localhost:5173`).

### Build de production

```bash
npm run build
npm run preview
```

---

## Contrôles

- **Marcher** : `ZQSD` / `WASD` / Flèches directionnelles (`↑ ↓ ← →`)
- **Courir** : maintenir `Shift`
- **Sauter** : `Espace`
- **Caméra** : Clic-glisser pour pivoter autour de l'avatar, molette pour zoomer/dézoomer

---

## Les 4 quartiers reliés de la ville ouverte

1. **Place de Séoul (Centre — Carrefour des Dramas)** : promenade de granit bordée de cerisiers en fleurs, fontaine lumineuse, *Dalbit Café*, *Seoul Pocha* et panneau directionnel.
2. **My Demon (Ouest — Quartier Gangnam Nocturne)** : avenue humide aux reflets cramoisis et dorés, gratte-ciels illuminés à enseignes néon Hangul en drapeau, berlines garées et monumentale *Horloge du Pacte*.
3. **Alchemy of Souls (Nord — Royaume de Daeho)** : grand pont cérémoniel sur le lac animé *Gyeongcheondaeho*, Porte Royale à double toiture *giwa*, cour de pavillons *Hanok* rétro-éclairés, lanternes célestes et autel de la Pierre de Glace.
4. **Goblin / Dokkaebi (Est — Ruelle d’Automne & Côte de Jumunjin)** : ruelle pavée *Doldam-gil* sous une voûte d'érables d'automne, librairie *Dokkaebi* et maison de thé au sarrasin, emblématique Porte Rouge et jetée de pierre ouvrant sur la mer et son phare rotatif.

---

## Architecture du projet

```text
src/
├── core/
│   ├── Engine.ts                  # Renderer Three.js, EffectComposer + UnrealBloomPass, boucle
│   ├── FollowCamera.ts            # Caméra troisième personne fluide + orbite souris + FOV course
│   ├── InputManager.ts            # Clavier AZERTY/QWERTY + Shift + Espace
│   └── Physics.ts                 # Gravité, saut, zones marchables, collisions et retour sûr
├── graphics/
│   ├── Textures.ts                # Textures procédurales (asphalte, pavés, giwa, hanji, vitrines, néons)
│   ├── Shaders.ts                 # Ciel dynamique, eau organique animée, particules adoucies
│   └── ArchitectureKit.ts         # Gratte-ciels, Hanok, Porte Daeho, cafés, arbres organiques, lampadaires
├── avatar/
│   ├── AvatarConfig.ts            # Configuration modulaire de l'avatar (couleurs, taille, accessoires)
│   └── Avatar.ts                  # Avatar 3D stylisé animé + mise à jour à chaud `updateConfig`
├── worlds/
│   ├── types.ts                   # Interface WorldDistrictDefinition & DistrictAtmosphere
│   ├── worldBackdrop.ts           # Montagnes organiques 360°, N Seoul Tower, océan/lac continu
│   ├── seoulCentralDistrict.ts    # Quartier Centre : Place de Séoul
│   ├── myDemonDistrict.ts         # Quartier Ouest : My Demon
│   ├── alchemyOfSoulsDistrict.ts  # Quartier Nord : Alchemy of Souls
│   ├── goblinDistrict.ts          # Quartier Est : Goblin (Dokkaebi)
│   ├── OpenWorldManager.ts        # Assemblage de la ville + fondu atmosphérique temps réel
│   └── index.ts                   # Registre des quartiers
├── ui/
│   └── Hud.ts                     # Badge quartier, boussole directionnelle live, bannière cinématique
├── style.css
└── main.ts
```

---

## Ajouter un nouveau quartier K-drama

Chaque quartier implémente l'interface `WorldDistrictDefinition` (`src/worlds/types.ts`). Pour étendre la ville (par exemple vers le Sud avec un quartier *Crash Landing on You* ou *Itaewon Class*) :

1. **Créer un fichier de quartier** (ex. `src/worlds/itaewonDistrict.ts`) qui exporte un objet `WorldDistrictDefinition` :
   - Définissez ses coordonnées `center: [x, z]` et `influenceRadius` pour le fondu atmosphérique.
   - Définissez son `atmosphere` (couleurs du ciel, brume, lumières, reflets de l'eau, intensité du bloom).
   - Dans `build({ textures })`, construisez votre décor (en réutilisant les briques de `src/graphics/ArchitectureKit.ts`) et renvoyez `{ group, walkableZones, obstacles, update }`, en raccordant vos `walkableZones` à une rue/place voisine.
2. **Enregistrer le quartier** dans `src/worlds/index.ts` en l'ajoutant au tableau `DISTRICTS`.
   La ville, la boussole du HUD, les collisions et les transitions atmosphériques le prendront immédiatement en compte.

---

## Personnaliser ou remplacer l'avatar

- **Personnalisation à chaud** : appelez `avatar.updateConfig({ scale, colors, accessories })` (défini dans `src/avatar/AvatarConfig.ts` et `src/avatar/Avatar.ts`) depuis un futur panneau UI sans toucher au moteur 3D.
- **Modèle 3D externe (`.glb` / `.gltf`)** : le moteur n'utilise que `avatar.root`, `avatar.setFacingYaw(yaw)` et `avatar.update(input, dt, elapsed)`. Vous pouvez donc remplacer la géométrie interne de `Avatar.ts` par un modèle chargé avec `GLTFLoader` et piloté par un `THREE.AnimationMixer`.
