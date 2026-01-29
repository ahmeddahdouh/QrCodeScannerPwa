# ScanFlow - PWA de Scan de Codes

Une Progressive Web App (PWA) complète pour scanner des codes-barres et QR codes avec gestion d'utilisateurs, historique et mode hors-ligne.

## 🚀 Fonctionnalités

### ✅ Authentification
- **Inscription** : Créez un compte avec nom, email et mot de passe
- **Connexion** : Authentification sécurisée avec stockage local
- **Déconnexion** : Sortie sécurisée du compte
- **Persistance** : Reste connecté entre les sessions

### 📱 Scanner
- **Scan QR Code** : Lecture de codes QR
- **Scan Code-barres** : Lecture de codes-barres (EAN, UPC, Code128, etc.)
- **Caméra temps réel** : Utilisation de la caméra de l'appareil
- **Retour visuel** : Animation de scan et feedback utilisateur
- **Copie rapide** : Copie du code scanné dans le presse-papiers

### 📊 Historique
- **Enregistrement automatique** : Tous les scans sont sauvegardés
- **Détection de duplicatas** : Identification des codes déjà scannés
- **Statistiques** : Total des scans, codes uniques, duplicatas
- **Recherche** : Filtrage de l'historique par code
- **Suppression** : Nettoyage complet de l'historique
- **Horodatage** : Date et heure de chaque scan

### 💾 Stockage
- **IndexedDB** : Base de données locale pour les données utilisateurs et scans
- **Mode hors-ligne** : Fonctionne sans connexion Internet
- **Cache intelligent** : Service Worker pour mise en cache des ressources
- **Persistance** : Données conservées localement sur l'appareil

### 🎨 Design
- **Interface moderne** : Design élégant avec animations fluides
- **Mode sombre** : Thème sombre par défaut
- **Responsive** : Adapté à tous les écrans (mobile, tablette, desktop)
- **Animations** : Transitions et micro-interactions soignées

## 📦 Technologies utilisées

- **HTML5** : Structure sémantique
- **CSS3** : Styles modernes avec variables CSS et animations
- **Vanilla JavaScript** : Logique sans framework
- **IndexedDB** : Base de données locale
- **Service Worker** : Cache et mode hors-ligne
- **ZXing Library** : Bibliothèque de scan de codes
- **Web APIs** : Camera, Clipboard, Vibration

## 🛠️ Installation

1. **Cloner ou télécharger les fichiers** :
   - index.html
   - styles.css
   - app.js
   - sw.js
   - manifest.json

2. **Serveur local** :
   La PWA nécessite un serveur HTTPS (ou localhost). Utilisez un serveur local :
   
   ```bash
   # Avec Python
   python -m http.server 8000
   
   # Avec Node.js (http-server)
   npx http-server
   
   # Avec PHP
   php -S localhost:8000
   ```

3. **Accéder à l'application** :
   Ouvrez `http://localhost:8000` dans votre navigateur

## 📱 Installation sur mobile

1. Ouvrez l'application dans votre navigateur mobile
2. Cliquez sur "Ajouter à l'écran d'accueil" (option du menu navigateur)
3. L'application sera installée comme une app native

## 🔒 Sécurité

- Les mots de passe sont hashés avant stockage
- Données stockées localement sur l'appareil
- Pas de transmission de données externes
- Session persistante sécurisée

⚠️ **Note** : Cette application utilise un hash simple pour la démonstration. En production, utilisez bcrypt ou une solution de hashing robuste côté serveur.

## 📝 Utilisation

### 1. Première connexion
1. Cliquez sur "Inscription"
2. Remplissez le formulaire (nom, email, mot de passe)
3. Validez pour créer votre compte

### 2. Scanner un code
1. Sur l'écran Scanner, cliquez sur "Démarrer le scan"
2. Autorisez l'accès à la caméra
3. Positionnez le code dans le cadre
4. Le code est automatiquement détecté et enregistré
5. Copiez le résultat ou lancez un nouveau scan

### 3. Consulter l'historique
1. Cliquez sur l'onglet "Historique"
2. Visualisez tous vos scans avec statistiques
3. Recherchez un code spécifique
4. Les duplicatas sont identifiés par un badge
5. Copiez ou supprimez les entrées

### 4. Mode hors-ligne
- L'application fonctionne sans Internet après la première visite
- Les scans sont enregistrés localement
- Toutes les fonctionnalités restent disponibles

## 🎯 Fonctionnalités avancées

### Détection de duplicatas
Lorsqu'un code est scanné :
- Vérification automatique dans l'historique
- Badge "Duplicata" si déjà scanné
- Notification visuelle à l'utilisateur
- Compteur de duplicatas mis à jour

### Statistiques en temps réel
- **Scans totaux** : Nombre total de scans effectués
- **Codes uniques** : Nombre de codes différents scannés
- **Duplicatas** : Nombre de scans en double

### Recherche intelligente
- Filtrage instantané de l'historique
- Recherche insensible à la casse
- Résultats en temps réel

## 🌐 Compatibilité

- ✅ Chrome/Edge (recommandé)
- ✅ Firefox
- ✅ Safari (iOS 13+)
- ✅ Opera
- ⚠️ Nécessite HTTPS ou localhost
- ⚠️ Nécessite accès caméra

## 🐛 Dépannage

### La caméra ne fonctionne pas
- Vérifiez les permissions de la caméra
- Utilisez HTTPS ou localhost
- Vérifiez qu'aucune autre app n'utilise la caméra

### Le scan ne détecte pas les codes
- Améliorez l'éclairage
- Tenez l'appareil stable
- Assurez-vous que le code est net et complet
- Essayez différentes distances

### L'application ne s'installe pas
- Vérifiez que vous utilisez HTTPS
- Vérifiez que le manifest.json est accessible
- Utilisez un navigateur compatible PWA

## 📄 Structure des fichiers

```
scanflow/
├── index.html          # Page principale
├── styles.css          # Styles et animations
├── app.js             # Logique applicative
├── sw.js              # Service Worker (cache)
├── manifest.json      # Manifeste PWA
└── README.md          # Documentation
```

## 🔄 Mises à jour

Le Service Worker met automatiquement à jour le cache. Pour forcer une mise à jour :
1. Ouvrez les DevTools (F12)
2. Onglet "Application" > "Service Workers"
3. Cliquez sur "Update"

## 🎨 Personnalisation

### Couleurs
Modifiez les variables CSS dans `styles.css` :
```css
:root {
    --primary: #3B82F6;
    --secondary: #10B981;
    --dark: #0F172A;
    /* ... */
}
```

### Animations
Ajustez les animations dans `styles.css` en modifiant les `@keyframes` et les `transition`.

## 🤝 Contribution

Cette application est fournie comme exemple éducatif. N'hésitez pas à :
- Améliorer le code
- Ajouter des fonctionnalités
- Corriger des bugs
- Partager vos modifications

## 📜 Licence

Code libre d'utilisation pour projets personnels et éducatifs.

## ⚠️ Avertissement

Cette application est un exemple de démonstration. Pour une utilisation en production :
- Implémentez une authentification serveur sécurisée
- Utilisez bcrypt pour le hashing des mots de passe
- Ajoutez une validation côté serveur
- Implémentez une sauvegarde cloud des données
- Ajoutez des tests automatisés
- Optimisez les performances

## 💡 Idées d'amélioration

- Export des données (CSV, JSON)
- Partage de codes entre utilisateurs
- Catégorisation des scans
- Notifications push
- Synchronisation cloud
- Support multi-langues
- Mode clair/sombre
- Analyse des types de codes
- Graphiques et rapports
- Import/Export de l'historique

---

**Développé avec ❤️ en Vanilla JavaScript**
