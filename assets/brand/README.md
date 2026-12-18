# Icône et démarrage Amani Pro

PNG de 1024 × 1024, avec leur source SVG. Le cœur reprend le tracé de `logoPaths.ts`, sans les ondes, illisibles à cette taille.

| Fichier | Usage | Réglage Expo |
|---|---|---|
| `icon.png` | Icône complète | `icon` |
| `adaptive-foreground.png` | Dessin, fond transparent | `android.adaptiveIcon.foregroundImage` |
| `adaptive-background.png` | Fond avec la bande ambre | `android.adaptiveIcon.backgroundImage` |
| `adaptive-monochrome.png` | Version une couleur | `android.adaptiveIcon.monochromeImage` |
| `splash-icon.png` | Logo de démarrage, jour et nuit | démarrage natif |

Couleur de secours du fond adaptatif : `#2E2359`. Utiliser l’image, car une couleur seule perd la bande ambre.
Fond de démarrage : `#2E2359` le jour, `#3D3270` la nuit, comme le premier écran.

La toile adaptative représente 108 dp. Le dessin tient dans le cercle sûr de 66 dp : ne pas ajouter de marge.
