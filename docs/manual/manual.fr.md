<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Manuel d’utilisation de LambdaPhi

Simulateur de commande moderne

<!-- BEGIN:version -->
**Version 1.34.3** (2026-12-24)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | Français | [Deutsch](manual.de.md) | [Español](manual.es.md) | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> Ce manuel est celui qu’ouvre le bouton **Aide** du simulateur. Les noms de l’écran sont ceux qu’affiche la page en français. Les captures d’écran ne figurent que dans la version affichée sur GitHub.

## Sommaire

<!-- BEGIN:toc -->
- [1. Introduction](#1-introduction)
  - [1.1 Qu’est-ce que LambdaPhi ?](#11-quest-ce-que-lambdaphi-)
  - [1.2 Ce qu’il faut pour l’utiliser](#12-ce-quil-faut-pour-lutiliser)
  - [1.3 Comment les noms sont écrits](#13-comment-les-noms-sont-écrits)
- [2. Démarrage rapide](#2-démarrage-rapide)
- [3. L’écran](#3-lécran)
  - [3.1 En-tête et barre d’outils](#31-en-tête-et-barre-doutils)
  - [3.2 Panneau des réglages](#32-panneau-des-réglages)
  - [3.3 Panneaux](#33-panneaux)
  - [3.4 Déplacer et redimensionner les panneaux](#34-déplacer-et-redimensionner-les-panneaux)
- [4. Régler le système](#4-régler-le-système)
  - [4.1 Systèmes d’exemple](#41-systèmes-dexemple)
  - [4.2 Écrire les matrices](#42-écrire-les-matrices)
  - [4.3 Entrer une fonction de transfert](#43-entrer-une-fonction-de-transfert)
  - [4.4 État initial, consigne (entrée) et temps final](#44-état-initial-consigne-entrée-et-temps-final)
- [5. Lire les panneaux](#5-lire-les-panneaux)
  - [5.1 Réponse temporelle et mouvement](#51-réponse-temporelle-et-mouvement)
  - [5.2 Plan de phase](#52-plan-de-phase)
  - [5.3 Valeurs propres et stabilité](#53-valeurs-propres-et-stabilité)
  - [5.4 Fonction de transfert](#54-fonction-de-transfert)
  - [5.5 Commandabilité et observabilité](#55-commandabilité-et-observabilité)
  - [5.6 Modes](#56-modes)
  - [5.7 Réponse fréquentielle (diagramme de Bode)](#57-réponse-fréquentielle-diagramme-de-bode)
  - [5.8 Étapes du calcul (à la main)](#58-étapes-du-calcul-à-la-main)
  - [5.9 Changement de coordonnées x = Tz](#59-changement-de-coordonnées-x--tz)
  - [5.10 Fonction de Lyapunov V(x) = xᵀPx](#510-fonction-de-lyapunov-vx--xᵀpx)
- [6. Concevoir la commande](#6-concevoir-la-commande)
  - [6.1 Retour d’état et placement de pôles](#61-retour-détat-et-placement-de-pôles)
  - [6.2 Commande optimale (LQR)](#62-commande-optimale-lqr)
  - [6.3 Asservissements](#63-asservissements)
  - [6.4 Perturbation et erreur de modèle](#64-perturbation-et-erreur-de-modèle)
  - [6.5 Observateur](#65-observateur)
  - [6.6 Commande numérique](#66-commande-numérique)
  - [6.7 Plusieurs entrées et plusieurs sorties](#67-plusieurs-entrées-et-plusieurs-sorties)
  - [6.8 Spécifications de conception](#68-spécifications-de-conception)
  - [6.9 Pôles dominants (approximation du second ordre)](#69-pôles-dominants-approximation-du-second-ordre)
  - [6.10 Lieu des pôles quand un paramètre varie](#610-lieu-des-pôles-quand-un-paramètre-varie)
  - [6.11 Balayage de paramètre](#611-balayage-de-paramètre)
- [7. Écrire les entrées : résumé](#7-écrire-les-entrées--résumé)
- [8. Tâches de conception et exercices d’autocontrôle](#8-tâches-de-conception-et-exercices-dautocontrôle)
  - [8.1 Les tâches](#81-les-tâches)
  - [8.2 Faire une tâche](#82-faire-une-tâche)
  - [8.3 Conception de référence](#83-conception-de-référence)
  - [8.4 En classe](#84-en-classe)
  - [8.5 Exercices d’autocontrôle](#85-exercices-dautocontrôle)
- [9. Enregistrer et partager](#9-enregistrer-et-partager)
- [10. Le manuel](#10-le-manuel)
<!-- END:toc -->

## 1. Introduction

### 1.1 Qu’est-ce que LambdaPhi ?

LambdaPhi (λΦ : la valeur propre λ et la matrice de transition d’état Φ) est un simulateur d’équations d’état qui fonctionne dans le navigateur. On choisit un système

dx/dt = A x + B u,   y = C x + D u

parmi des exemples (moteur à courant continu, masse-ressort-amortisseur, pendule inversé sur chariot, système à quatre réservoirs) ou on écrit les matrices A, B, C, D, et on voit sa réponse, ses valeurs propres, sa fonction de transfert, sa commandabilité et son observabilité. On conçoit un retour d’état (placement de pôles et LQR), un asservissement, un observateur, une commande numérique et la commande de systèmes à plusieurs entrées et plusieurs sorties, et l’on voit aussitôt la réponse. Les tâches de conception donnent un problème différent pour chaque numéro et notent si une conception satisfait les spécifications.

Il a été conçu pour un cours d’automatique moderne et pour le manuel *Hands-On Modern Control* ; c’est l’application sœur de SigmaOmega, le simulateur d’automatique classique.

### 1.2 Ce qu’il faut pour l’utiliser

Un seul fichier HTML, qui fonctionne sans installation dans un Chrome, Edge, Firefox ou Safari récent. Tout est calculé dans le navigateur ; les réglages ne sont envoyés nulle part. Les liens de l’édition Web du manuel ouvrent le simulateur avec les réglages d’un exemple ou d’un exercice. Les formules des panneaux (matrices, fonctions de transfert, …) sont composées par MathJax si le réseau est accessible, et affichées en texte sinon.

### 1.3 Comment les noms sont écrits

Les noms affichés à l’écran sont écrits en **gras**. Les éléments des réglages sont écrits « sous-titre › élément » (par exemple **Commande › Nature**), ou « groupe › élément » dans un groupe sans sous-titre (par exemple **Perturbation › Nature**).

## 2. Démarrage rapide

1. Choisissez **Pendule inversé sur chariot** dans **Nature › Modèle**, écrivez `[0; 0.1; 0; 0]` dans **État initial › x(0)**, affichez **Consigne (entrée)** avec **Système** et choisissez **Aucune (réponse libre)** dans **Nature** : le pendule part incliné de 0,1 rad.
2. Regardez la **Réponse temporelle** et l’**Animation** : la position verticale est instable et le pendule tombe. **Pôles et zéros** montre une valeur propre de A à partie réelle positive.
3. Affichez **Correcteur** avec **Système**, choisissez **Retour d’état u = −Kx + v** dans **Commande › Nature** et écrivez `-2, -3, -2±1j` dans **Pôles**. Le gain K qui place là les pôles de la boucle fermée est calculé, et le pendule se redresse.
4. Revenez à **Procédé** (**Système**) et cochez **Nature › Comparer avec le modèle avant linéarisation** pour tracer en pointillés la réponse des équations du mouvement elles-mêmes. Inclinez davantage le pendule pour voir où elle s’écarte du modèle linéaire.
5. **Fichier › Copier le lien** donne un lien qui ouvre ces réglages.

<!-- shot: overview -->
![Réponse libre du pendule inversé](img/overview.fr.png)

## 3. L’écran

### 3.1 En-tête et barre d’outils

L’en-tête porte le nom, le choix de la langue (les dix langues de SigmaOmega : 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский ; ce manuel est écrit dans chacune d’elles) et la version (sur un téléphone, seulement le nom et la langue). Les boutons de la barre d’outils :

| Bouton | Ce qu’il fait |
|---|---|
| **Fichier** | Menu : **Ouvrir un fichier** (ouvre les réglages d’un fichier enregistré), **Enregistrer dans un fichier** (enregistre les réglages dans un fichier JSON), **Copier le lien** (copie un lien dont l’adresse contient les réglages), **Nom et énoncé du scénario** (chapitre 9), **Comparer et réinitialiser** (garde des réponses à comparer ; chapitre 9), **Valeurs par défaut** (remet tous les réglages à leurs premières valeurs) et **Exporter les résultats** (réponse temporelle, valeurs propres et pôles, réponse fréquentielle, schéma-bloc et matrices dans des fichiers ; chapitre 9) |
| **Graphiques** | Choisit les autres panneaux affichés : **Schéma-bloc**, **Équation d’état**, **Fonction de transfert**, **Réponse temporelle**, **Réponse fréquentielle (diagramme de Bode)**, **Plan de phase**, **Animation** et **Lieu des pôles quand un paramètre varie** (la liste reste ouverte pendant que vous en choisissez plusieurs). Au début, seuls **Réponse temporelle**, **Schéma-bloc** et **Équation d’état** sont affichés. Un panneau que les réglages n’utilisent pas n’apparaît que lorsqu’il est utilisé. Les panneaux choisis sont gardés dans le lien et le fichier, et **Valeurs par défaut** ramène les premiers. Les panneaux des exercices ne sont pas dans ce menu : un exercice choisi dans **Exercices** affiche son panneau |
| **Système** | Choisit la partie affichée dans le panneau des réglages (procédé, correcteur, consigne (entrée), perturbation, bruit de mesure, saturation de la commande, spécifications de conception) (3.2) |
| **Analyse et conception** | Choisit les panneaux d’analyse et de conception : **Pôles et zéros**, **Modes (modes propres)**, **Commandabilité et observabilité**, **Retour d’état**, **Observateur**, **Commande numérique**, **Cahier des charges**, **Pôles dominants (approximation du second ordre)**, **Balayage de paramètre**, **Changement de coordonnées x = Tz**, **Fonction de Lyapunov V(x) = xᵀPx** et **Étapes du calcul (à la main)** (la liste reste ouverte pendant que vous en choisissez plusieurs). Un panneau que les réglages n’utilisent pas n’apparaît que lorsqu’il est utilisé |
| **Exercices** | Menu : les exercices d’autocontrôle (quinze types) et les tâches de conception (quatre types) sous des rubriques numérotées dans l’ordre des chapitres du manuel (**1. Modèles et leurs solutions** à **9. Exercices de conception**) ; choisissez-en un, ou **Aucun (pas d’exercice)**. Dans une petite fenêtre il y a moins de colonnes et le reste défile ; une tâche de conception règle son procédé et ses conditions (la commande est effacée) et affiche le panneau **Exercice de conception**, un exercice d’autocontrôle affiche le panneau **Exercice d’autoévaluation** (chapitre 8) |
| **Affichage** | Menu : les dispositions **1 colonne**, **2 colonnes** et **Côte à côte**, et **Réinitialiser la disposition** (remet la disposition et la taille des panneaux, ainsi que la largeur des réglages, à leur premier état) (3.4) |
| **Aide** | Ouvre ce manuel |

### 3.2 Panneau des réglages

Comme dans SigmaOmega, **≪** dans la bande au-dessus des réglages les replie en un bouton étroit **≫ Réglages** (les panneaux s’élargissent), et ce bouton les rouvre ; **⇔** les élargit à la moitié de la fenêtre, et un second clic leur rend leur première largeur. Lorsque les réglages sont repliés, choisir une partie dans **Système** ou cliquer une partie du schéma-bloc les affiche aussi. Le panneau des réglages à gauche montre une des parties du système de commande ; comme dans SigmaOmega, on la choisit avec **Système** dans la barre d’outils : **Procédé** (avec les sous-titres **Système**, **État initial** et **Procédé simulé**), **Correcteur** (**Commande**, **Observateur**, **Commande numérique**), **Consigne (entrée)**, **Perturbation**, **Bruit de mesure** et **Saturation de l’actionneur**. Au début, **Procédé** est affiché. La partie affichée est aussi gardée dans le lien et le fichier, et cliquer une partie du schéma-bloc affiche sa partie des réglages. La durée de calcul de la réponse (le temps final) se règle dans le panneau **Réponse temporelle**. Tout est recalculé à chaque modification. Quand une expression ou une matrice ne peut pas être lue, la raison s’affiche en rouge en dessous.

### 3.3 Panneaux

Les panneaux à droite ; certains apparaissent avec la fonction qui les utilise.

| Panneau | Ce qu’il montre |
|---|---|
| **Exercice de conception n : …** | Le numéro de la tâche de conception, les boutons **Commencer l’exercice** et **Conception de référence**, le problème, les exigences et spécifications avec leur note (chapitre 8) |
| **Exercice d’autoévaluation n : …** | Le numéro de l’exercice d’autocontrôle, le problème, les champs de réponse, Vérifier, les étapes, Essayer dans le simulateur (8.5) |
| **Cahier des charges** | Chaque spécification de conception avec sa valeur et ✓ ou ✗, et si toutes sont satisfaites (6.8) |
| **Lieu des pôles** | Les pôles quand un paramètre varie de 1/100 à 100 fois sa valeur, la valeur pointée, un clic la met dans les réglages (6.10) |
| **Balayage de paramètre** | Les réponses pour plusieurs valeurs d’un paramètre tracées ensemble, et un tableau des pôles, de la stabilité, du dépassement, du temps de réponse, du plus grand \|u\| et des spécifications ; un clic sur une ligne met sa valeur dans les réglages (6.11) |
| **Pôles dominants (approximation du second ordre)** | Les pôles dominants, les valeurs mesurées par les formules et sur la réponse, si l’approximation vaut, des pôles à partir de ζ et ωn (6.9) |
| **Réponse temporelle** | États, sorties et entrées en fonction du temps ; les cases au-dessus choisissent ce qui est tracé |
| **Animation** | Une image du système d’exemple en mouvement ; **Lecture** et le curseur déplacent le temps |
| **Schéma-bloc** | Le schéma-bloc de tout le système : le procédé (A, B, C, D), le correcteur (retour d’état, observateur), la consigne, la perturbation, le bruit et le bloqueur d’ordre zéro. Seules les parties utilisées par les réglages sont tracées ; en commande numérique le correcteur est dans un cadre en pointillés. Cliquer une partie affiche ses réglages |
| **Plan de phase** | La trajectoire de deux états (choisis dans **Horizontal** et **Vertical**) |
| **Pôles et zéros** | Dans un même plan complexe, les valeurs propres de A (avec une commande, les pôles de la boucle fermée) et les zéros de la fonction de transfert choisie ; un tableau des valeurs propres avec la stabilité, et un des zéros |
| **Réponse fréquentielle (diagramme de Bode)** | Gain et phase du procédé, de la boucle fermée ou de la boucle, avec les marges de gain et de phase de la boucle (5.7) |
| **Modes** | Un tableau des valeurs propres, vecteurs propres et coefficients ; le mouvement dans chaque mode et leur somme ; x(0) placé sur un vecteur propre (5.6) |
| **Retour d’état** | Le gain K, le polynôme caractéristique de la boucle fermée, le plus grand \|u\|, les valeurs mesurées de l’asservissement, P et le coût du LQR |
| **Observateur** | Le gain L de l’observateur, ses pôles, l’erreur d’estimation |
| **Commande numérique** | A_d, B_d, le plan z, la fonction de transfert discrète, le correcteur sous forme de programme |
| **Fonction de transfert** | La seule fonction de transfert d’une entrée vers une sortie ; avec plusieurs entrées et sorties, aussi la matrice de transfert |
| **Commandabilité et observabilité** | Les rangs des matrices de commandabilité et d’observabilité, le test pour chaque valeur propre, les formes canoniques |
| **Équation d’état** | Les A, B, C, D utilisées |

Tous les graphiques se manipulent de la même façon :

- **Zoom** : tournez la molette sur un graphique (autour du pointeur ; <kbd>Shift</kbd> : horizontalement seulement, <kbd>Alt</kbd> : verticalement seulement ; le plan complexe et le plan de phase gardent la même échelle sur les deux axes).
- **Déplacer** : faites glisser le graphique (sur le graphique des valeurs propres, un pôle saisi est déplacé à la place).
- **Graphique entier** : double-cliquez dessus. Une plage zoomée est gardée quand les réglages changent, jusqu’à ce que le graphique entier soit réaffiché.
- **Boutons** : quand le pointeur est sur un graphique, **＋**, **−**, **Ajuster** et **PNG** (enregistrer en image ; chapitre 9) apparaissent en haut à droite. **Ajuster** est mis en évidence tant que le graphique est zoomé.
- **Info-bulle** : le pointeur près d’un point d’une courbe ou d’un pôle × affiche ses valeurs (axe horizontal et vertical ; dans le plan complexe, partie réelle et imaginaire) et le nom de la courbe.

### 3.4 Déplacer et redimensionner les panneaux

Comme dans SigmaOmega, les panneaux se déplacent et se redimensionnent. Ils sont disposés en rangées, jusqu’à quatre côte à côte ; dans la première disposition, le schéma-bloc est en haut.

- **Fermer** : le **×** en haut à droite d’un panneau le ferme (choisissez-le dans **Graphiques** ou **Analyse et conception** pour le réafficher).
- **Dispositions prédéfinies** : **1 colonne** (un panneau par rangée), **2 colonnes** (deux par rangée) et **Côte à côte** (jusqu’à quatre par rangée) dans **Affichage**. Le schéma-bloc, s’il est affiché, est dans la rangée du haut, et les panneaux non affichés viennent après. Les largeurs sont égalisées ; les hauteurs sont gardées.
- **Déplacer** : faites glisser le ⠿ en haut à gauche d’un panneau. Déposé à côté d’un autre panneau, il rejoint sa rangée ; déposé entre deux rangées (près du bord haut ou bas d’un panneau), il forme sa propre rangée. Une ligne bleue montre où il sera déposé. ⠿ sélectionné, les flèches le déplacent aussi (← → dans la rangée, ↑ ↓ vers la rangée du dessus ou du dessous).
- **Écrans étroits** : quand la fenêtre rétrécit, les panneaux restent à droite des réglages aussi longtemps que possible (les réglages rétrécissent d’abord, jusqu’à 220 px) ; à 640 px de large ou moins, une bande en bas bascule entre les réglages et les graphiques.
- **Sous les réglages** : comme dans SigmaOmega, le **⇤** à droite du titre d’un panneau le place sous le panneau des réglages, à sa largeur. Faire glisser le ⠿ sur le panneau des réglages fait de même, entre les panneaux qui y sont déjà. Là, **⇥** le remet à sa place parmi les graphiques, comme le faire glisser de nouveau vers eux (↑↓ changent son ordre sous les réglages). Il reste toujours au moins un panneau parmi les graphiques (le **⇤** du dernier est indisponible). Replier les réglages masque les panneaux qui sont dessous. Le panneau de l’exercice choisi dans le menu **Exercices** (tâche de conception ou exercice d’autocontrôle) s’affiche seul en haut des graphiques à droite ; déplacé ailleurs, il y reste jusqu’à ce qu’un autre exercice soit choisi.
- **Dans une fenêtre séparée** : comme dans SigmaOmega, le **⧉** à droite du titre d’un panneau le déplace dans une nouvelle fenêtre du navigateur ; les parties du panneau des réglages (procédé, correcteur, consigne, …) se déplacent de même avec le **⧉** en haut à droite, et ce manuel avec le **⧉** de sa bande (**↩** les ramène). Chacun laisse dans le panneau des réglages une note (visible quand sa partie est choisie dans Système) avec des boutons pour afficher la fenêtre ou le ramener. Dans la nouvelle fenêtre il la remplit (largeur et hauteur), est redessiné quand les réglages changent, et ses graphiques se zooment, se déplacent et ont des info-bulles comme dans la page. **↩** dans la fenêtre, ou fermer la fenêtre, le ramène à sa place (de même s’il est masqué ou si les réglages ne l’utilisent plus). Il reste toujours au moins un panneau parmi les graphiques. Les fenêtres se ferment avec la page ; celles qui étaient ouvertes à ce moment se rouvrent à leur place avec **Affichage › Rouvrir les fenêtres séparées** (le navigateur peut n’en ouvrir qu’une par clic : choisissez-le de nouveau pour les autres). Un message le signale si le navigateur bloque les fenêtres surgissantes.
- **Hauteur** : faites glisser le bord inférieur d’un panneau pour changer sa hauteur : celle du dessin (schéma-bloc compris), ou du corps d’un panneau de texte et de tableaux, qui défile à l’intérieur s’il est plus court que son contenu.
- **Largeur** : faites glisser la séparation entre deux panneaux côte à côte pour partager la largeur. Chaque panneau a sa largeur minimale (son graphique ou tableau reste lisible, ou la largeur de son contenu s’il est plus large) et ne devient pas plus étroit. Quand la fenêtre est trop étroite pour tenir les panneaux d’une rangée à leur largeur minimale, seule cette rangée les empile verticalement. Pendant le déplacement d’un panneau, la page défile près du haut ou du bas de la fenêtre. Le bord droit des réglages, ou le **⇔** au-dessus, fixe la largeur des réglages.

Bords et séparations se déplacent aussi avec les flèches, et un double-clic rend la première taille ; Échap pendant un glissement annule tout. La disposition est gardée dans le navigateur pour la prochaine visite ; **Affichage › Réinitialiser la disposition** ramène la première. Sur un écran étroit les panneaux sont en une seule colonne.

**Barre de menus** : les menus sont dans l’ordre de SigmaOmega. Chaque menu montre une icône quand tous tiennent sur une ligne avec leur icône ; sinon les icônes disparaissent, et si les noms ne tiennent toujours pas, les menus prennent des noms courts (**Système**, **Analyse**, **Graphiques**, **Affichage**). Dans la fenêtre la plus étroite, **Aide** n’est plus que l’icône ?.

**Téléphone** (640 px de large ou moins) : une bande en bas avec **Réglages** et **Graphiques** affiche soit le panneau des réglages, soit les panneaux. Choisir une partie dans **Système** affiche les réglages, choisir un panneau dans **Graphiques** ou **Analyse et conception** affiche les graphiques. Le ⠿ et les bords ne sont pas affichés.

## 4. Régler le système

### 4.1 Systèmes d’exemple

Choisissez dans **Nature › Modèle**. Les paramètres commencent aux valeurs du tableau et se modifient en dessous. Plus bas, **États** indique ce qu’est physiquement chaque état x₁, x₂, …, avec son unité.

| Modèle | États | Entrées | Sorties | Paramètres |
|---|---|---|---|---|
| Moteur à courant continu | ω, i | v | ω | J, b, K, R, L |
| Masse-ressort-amortisseur | x, v | f | x | m, c, k |
| Pendule inversé sur chariot | x, θ, ẋ, θ̇ | f | x, θ | M, m, l, g |
| Système à quatre réservoirs | h1 … h4 | v1, v2 | h1, h2 | S, a, k, γ1, γ2, v0, g |

Le pendule inversé sur chariot est linéarisé autour de la position verticale, le système à quatre réservoirs autour de son point de fonctionnement. Pour ces deux, **Comparer avec le modèle avant linéarisation** trace en pointillés la réponse des équations du mouvement avant linéarisation (Runge–Kutta). Avec un retour d’état ou un asservissement, le même correcteur agit aussi sur ce modèle. Les états et sorties du système à quatre réservoirs sont des écarts au point de fonctionnement, et son **Instant final** commence à 300 s.

**Modifier sous forme de matrices** passe au système **Matrices (saisir A, B, C, D)** en recopiant les matrices de l’exemple, pour les modifier.

### 4.2 Écrire les matrices

Avec **Matrices (saisir A, B, C, D)** on écrit A, B, C, D :

- espaces ou virgules entre les éléments d’une ligne, points-virgules entre les lignes : `[0 1; -2 -3]` (les `[ ]` extérieurs peuvent être omis) ;
- un élément peut être une expression (`2*pi`, `sqrt(2)`, `1e-3`), mais pas le symbole d’un paramètre ;
- un D vide est la matrice nulle. Jusqu’à 20 états.

### 4.3 Entrer une fonction de transfert

Avec **Fonction de transfert N(s)/D(s)** on écrit les coefficients du numérateur et du dénominateur par puissances décroissantes de s, par exemple `[1 3 2]`. **Réalisation** choisit la **Forme canonique de commandabilité** ou l’**Forme canonique d’observabilité** pour A, B, C, D.

### 4.4 État initial, consigne (entrée) et temps final

- **État initial › x(0)** : par exemple `[1; 0]` (ligne ou colonne). Vide : zéro.
- **Consigne (entrée) › Nature** : **Aucune (réponse libre)**, **Échelon**, **Impulsion**, **Sinus**, **Rampe**. Avec plusieurs entrées, **Appliquée à** en choisit une. Dans un asservissement l’entrée est la consigne r.
- **Instant final (s)** dans le panneau **Réponse temporelle** : la durée de calcul de la réponse.

La réponse aux instants d’échantillonnage est exacte : elle est calculée par l’exponentielle de matrice du système complété par le système qui engendre l’entrée.

## 5. Lire les panneaux

### 5.1 Réponse temporelle et mouvement

La **Réponse temporelle** trace les grandeurs choisies (**États**, **Sorties**, **Entrées**) en fonction du temps. La réponse du modèle avant linéarisation et l’estimation de l’observateur sont superposées ; la légende indique le type de chaque ligne. L’**Animation** dessine le système d’exemple dans l’état à l’instant du curseur.

### 5.2 Plan de phase

La trajectoire avec deux états pour axes. Pour un système à deux états, des flèches montrent la direction de dx/dt et des droites celles des vecteurs propres : partant d’un vecteur propre d’une valeur propre réelle, l’état se rapproche (ou s’éloigne) de l’origine le long de cette direction.

### 5.3 Valeurs propres et stabilité

**Pôles et zéros** trace les valeurs propres en × dans le plan complexe et donne leurs parties réelle et imaginaire dans un tableau. Le système est asymptotiquement stable quand toutes les parties réelles sont négatives. Avec une commande, les pôles de la boucle fermée sont les × rouges et les valeurs propres de A restent dans une autre couleur ; avec un observateur, ses pôles sont des × bleus et le tableau donne les pôles de toute la boucle. Dans le même plan, les zéros de la fonction de transfert choisie dans le panneau **Fonction de transfert** sont tracés en ○, et un second tableau donne leurs parties réelle et imaginaire.

### 5.4 Fonction de transfert

La **Fonction de transfert** donne la seule fonction de transfert de l’entrée choisie vers la sortie (avec plusieurs entrées et sorties, aussi la matrice de transfert). Ses zéros (○) sont tracés avec les valeurs propres dans le panneau **Pôles et zéros** et y sont listés ; quand un pôle et un zéro coïncident, ce panneau indique qu’une partie du système n’est pas excitée par cette entrée ou n’est pas vue à cette sortie (chapitre 6 du manuel). Les valeurs mesurées de la réponse indicielle sont dans les panneaux **Cahier des charges** et **Pôles dominants (approximation du second ordre)**.

### 5.5 Commandabilité et observabilité

Les matrices de commandabilité et d’observabilité, leurs rangs et la conclusion, et le test pour chaque valeur propre (test PBH). Pour une entrée et une sortie, aussi les formes canoniques commandable et observable ; **Utiliser ces matrices** passe à cette forme.

Une valeur propre non commandable reste en place quel que soit K, et une non observable quel que soit le gain L de l’observateur ; le graphique de **Pôles et zéros** entoure les premières d’un carré en pointillés et les secondes d’un losange en pointillés. Le placement de pôles (et l’observateur) les garde : écrivez-les parmi les pôles, et ceux de la partie commandable (observable) sont placés avec les autres ; sinon le texte des pôles les nomme. Un pôle entouré ne peut pas être déplacé ; le presser en dit la raison.

### 5.6 Modes

Le panneau **Analyse et conception › Modes (modes propres)** écrit le mouvement libre ẋ = F x depuis x(0) (F = A sans commande, A − BK avec un retour d’état, la boucle avec l’intégrateur et z(0) = 0 pour un asservissement avec intégrateur ; consigne nulle) comme une somme de modes x(t) = Σ cᵢ e^{λᵢt} vᵢ. Le tableau donne pour chaque mode la valeur propre λᵢ (avec la constante de temps τ si elle est réelle, ζ et ωn pour une paire complexe), le vecteur propre vᵢ (de longueur un, son plus grand élément réel positif) et le coefficient c = V⁻¹ x(0) (V : les vecteurs propres côte à côte). Une paire complexe est un seul mode 2 Re(c e^{λt} v), qui oscille.

Le graphique trace, pour l’état ou la sortie choisis dans **Afficher**, le mouvement dans chaque mode (pointillés) et leur somme (trait plein, e^{Ft} x(0)). **x(0) = v** dans une ligne met ce vecteur propre (sa partie réelle pour une paire) dans x(0), de sorte que le mouvement libre ne contienne que ce mode (non proposé avec un intégrateur). Quand une valeur propre multiple a moins de vecteurs propres indépendants que sa multiplicité (un bloc de Jordan, par exemple deux pôles égaux placés pour un système à une entrée), le mouvement a des termes t e^{λt} et n’est pas une somme de modes : seules les valeurs propres sont données. Avec un observateur, le panneau montre les modes du retour d’état (l’erreur x − x̂ a ceux de A − LC) ; en commande numérique, ceux de la conception en temps continu.

### 5.7 Réponse fréquentielle (diagramme de Bode)

Le panneau **Graphiques › Réponse fréquentielle (diagramme de Bode)** trace le gain (dB) et la phase (°) de G(jω) = C(jωI − A)⁻¹B + D en deux graphiques l’un au-dessus de l’autre, en fonction de la pulsation ω sur un axe logarithmique, de deux décades sous les valeurs propres à deux décades au-dessus. **De** choisit :

- **Procédé P(s)** : de l’entrée vers la sortie choisies dans **De l’entrée** et **À la sortie** (le même choix que le panneau de la fonction de transfert).
- **Boucle fermée** (avec une commande) : de l’entrée v du retour d’état, ou de la consigne r d’un asservissement, vers la sortie. Un asservissement a 0 dB aux basses fréquences (pas d’erreur statique).
- **Boucle L(s) (ouverte à l’entrée)** (procédé à une entrée avec une commande) : la boucle ouverte à l’entrée du procédé, L(s) = K(sI − A)⁻¹B ; avec un intégrateur, [K Kz] du système augmenté ; avec un observateur, −C(s)P(s) avec le correcteur C(s) de la sortie vers l’entrée. Les zéros de 1 + L(s) sont les pôles de la boucle fermée. Il donne la **Marge de gain** (−|L| en dB là où la phase vaut −180°) et la **Marge de phase** (180° + ∠L là où |L| = 0 dB) avec leur ω, et trace en pointillés 0 dB, −180° et les croisements. ∞ quand il n’y a pas de croisement (la boucle d’un LQR a au moins 60° de marge de phase et une marge de gain infinie).

En commande numérique, seul le procédé est tracé. L’info-bulle du graphique donne ω en rad/s.

### 5.8 Étapes du calcul (à la main)

Le panneau **Analyse et conception › Étapes du calcul (à la main)** montre pas à pas comment les résultats des autres panneaux s’obtiennent à la main, avec les nombres du système des réglages (avec une erreur de modèle, ceux du modèle de conception). Choisissez le calcul dans **Calcul** :

- **Polynôme caractéristique et valeurs propres** : la matrice sI − A, son déterminant det(sI − A) (pour deux états, par tr A et det A), ses racines et ce qu’elles disent de la stabilité.
- **Fonction de transfert C(sI − A)⁻¹B + D** : le dénominateur det(sI − A), la matrice adjointe adj(sI − A) (une matrice de polynômes), le numérateur C adj(sI − A) B et G(s) avec D ajouté ; avec plusieurs entrées ou sorties, de l’entrée vers la sortie choisies dans le panneau de la fonction de transfert. Les racines communes au numérateur et au dénominateur sont signalées : elles se simplifient, et ces valeurs propres ne sont pas commandables depuis cette entrée ou pas observables à cette sortie.
- **Matrice de commandabilité et son rang**, **Matrice d’observabilité et son rang** : chaque bloc (AB, A²B, … ; CA, CA², …) comme produit, la matrice assemblée, son déterminant quand elle est carrée, le rang et la conclusion.
- **Placement de pôles (formule d’Ackermann)** (retour d’état, ou asservissement à précompensation, à une entrée, avec K par les pôles) : α(s) à partir des pôles, U<sub>c</sub> et son inverse, α(A), K = [0 ⋯ 0 1] U<sub>c</sub><sup>−1</sup> α(A), et la vérification det(sI − A + BK) = α(s).
- **Gain de l’observateur (formule d’Ackermann)** (observateur d’ordre plein d’une sortie) : de même avec U<sub>o</sub>, L = α(A) U<sub>o</sub><sup>−1</sup> [0 ⋯ 0 1]<sup>T</sup> et det(sI − A + LC).

Les nombres sont ceux que montrent les autres panneaux, si bien que les étapes servent à vérifier un calcul à la main. Les formules larges défilent latéralement.

### 5.9 Changement de coordonnées x = Tz

Le panneau **Analyse et conception › Changement de coordonnées x = Tz** écrit le système dans un nouvel état z avec x = Tz : ż = T⁻¹AT z + T⁻¹B u, y = CT z + Du. Choisissez T dans **Coordonnées** :

- **Forme modale (vecteurs propres)** : les vecteurs propres comme colonnes de T, de sorte que T⁻¹AT est diagonale ; une paire complexe σ ± jω donne ses parties réelle et imaginaire, et un bloc [σ ω; −ω σ]. Une valeur propre multiple avec trop peu de vecteurs propres n’a pas de forme modale.
- **Forme canonique de commandabilité**, **Forme canonique d’observabilité** (une entrée et une sortie, commandable ou observable) : le T qui donne cette forme.
- **Une matrice T écrite** : toute matrice inversible n × n écrite dans **T =**.

Le panneau donne T et les matrices en z, et met côte à côte ce qui ne change pas : les valeurs propres, la fonction de transfert (celle choisie dans le panneau de la fonction de transfert) et les rangs des matrices de commandabilité et d’observabilité, chacun avec un ✓. Le graphique montre les états z(t) = T⁻¹x(t) de la réponse temporelle : ils diffèrent de x(t), mais la sortie y(t) est la même. **Utiliser ces matrices** passe le système aux matrices en z.

### 5.10 Fonction de Lyapunov V(x) = xᵀPx

Le panneau **Analyse et conception › Fonction de Lyapunov V(x) = xᵀPx** résout l’équation de Lyapunov FᵀP + PF = −Q pour la matrice F du mouvement libre (A sans commande ; la boucle fermée avec un retour d’état ou un asservissement, le F du panneau des modes) et un Q défini positif écrit dans **Q =** (vide : l’identité ; une ligne de ses éléments diagonaux suffit). Il donne P, ses valeurs propres et la conclusion : P est défini positif exactement quand le système est asymptotiquement stable, et alors V(x) = xᵀPx décroît le long de tout mouvement (dV/dt = −xᵀQx). Il trace V(x(t)) le long du mouvement libre depuis x(0) et, avec deux états, des courbes de niveau V = c en pointillés avec le mouvement, qui les traverse vers l’intérieur.

## 6. Concevoir la commande

### 6.1 Retour d’état et placement de pôles

Choisissez **Retour d’état u = −Kx + v** dans **Commande › Nature**. Le **Gain K** s’obtient de trois façons :

- **Placement de pôles** : écrivez les pôles de la boucle fermée dans **Pôles**, par exemple `-2, -3, -1±2j` (± donne une paire conjuguée). Pour une entrée, K est obtenu par la formule d’Ackermann. Les pôles se déplacent aussi à la souris : les × rouges du graphique des valeurs propres.
- **Saisir K** : écrivez K comme une matrice.
- **LQR (pondérations Q, R)** : section 6.2.

L’entrée réglée dans **Consigne (entrée)** devient v, ajoutée à −Kx. Le panneau **Retour d’état** donne K, le polynôme caractéristique det(sI − A + BK) de la boucle fermée et le plus grand \|u\|.

Avec plusieurs entrées, **Plusieurs entrées** choisit **Le plus petit gain trouvé** (parmi des gains trouvés de plusieurs façons, celui de plus petite norme de Frobenius) ou **Réunir les entrées par des poids g** (u = g w réunit les entrées en une, et K = g k : la méthode du manuel).

<!-- shot: feedback -->
![Retour d’état du pendule inversé](img/feedback.fr.png)

### 6.2 Commande optimale (LQR)

Choisissez **LQR (pondérations Q, R)** dans **Gain K** et écrivez les poids du coût J = ∫(xᵀQx + uᵀRu)dt : Q des états et R des entrées, comme matrices ou lignes de leurs éléments diagonaux (`[1 10 1 1]`). Le panneau donne la solution P de l’équation de Riccati, le coût minimal J = x(0)ᵀP x(0) depuis x(0) et, pour une entrée, la plus petite différence de retour |1 + K(jωI − A)⁻¹B| (au moins 1 : la condition du cercle). Dans un asservissement avec intégrateur, Q a n + 1 lignes, la dernière pour l’intégrale de l’erreur.

### 6.3 Asservissements

Choisissez **Asservissement : précompensation** ou **Asservissement : intégrateur** dans **Commande › Nature**. L’entrée réglée dans **Consigne (entrée)** devient la consigne r, que suit la sortie choisie dans **Sortie asservie**.

- Précompensation : u = −Kx + N r, N rendant le gain statique égal à 1. Une erreur de modèle ou une perturbation laisse une erreur statique.
- Intégrateur : u = −Kx + kI∫(r − y)dt, avec K et kI par les n + 1 pôles du système augmenté (ou par LQR). Une perturbation en échelon ou une erreur de modèle ne laisse pas d’erreur statique.

Le panneau donne la valeur finale, l’erreur à la fin, le dépassement (par rapport à la valeur finale), le temps de montée, le temps de réponse et le plus grand \|u\|, mesurés avant le début de la perturbation. Les limites écrites dans **Système › Cahier des charges** reçoivent ✓ si elles sont satisfaites et ✗ sinon (6.8).

Avec plusieurs sorties, **Toutes les sorties** dans **Sortie asservie** fait suivre à chaque sortie sa propre consigne (précompensation par l’inverse du gain statique, ou un intégrateur par sortie).

### 6.4 Perturbation et erreur de modèle

- **Perturbation** : d s’ajoute à l’entrée du procédé (le procédé reçoit u + d) : son **Nature** (échelon, sinus), **Amplitude**, instant de début (**À partir de l’instant**) et, pour un sinus, **Pulsation**.
- **Procédé simulé › Le procédé diffère du modèle utilisé pour la conception** : le procédé simulé reçoit ses propres paramètres tandis que la conception garde le modèle, pour éprouver la robustesse de la conception.
- **Saturation de l’actionneur** : avec **Limiter chaque entrée à |u| ≤ u_max**, l’entrée calculée par le correcteur est limitée à ±**Plus grande entrée u_max** sur chaque entrée avant d’atteindre le procédé. L’observateur et la réponse utilisent l’entrée limitée. Il n’y a pas d’anti-emballement : un intégrateur continue d’intégrer pendant que l’entrée est limitée (on voit son emballement).

### 6.5 Observateur

Choisissez **Observateur d’ordre complet** (n pôles) ou **Observateur d’ordre réduit** (n − p pôles, p le nombre de sorties) dans **Observateur › Nature** et écrivez ses **Pôles**. L’observateur estime l’état à partir de la sortie y et de l’entrée u ; avec une commande, le correcteur utilise l’estimation x̂ au lieu de x. **x̂(0)** est l’estimation initiale (vide : zéro). **Bruit de mesure › Écart type du bruit de mesure** ajoute un bruit gaussien à la sortie mesurée (mêmes réglages, même bruit).

La réponse temporelle trace aussi l’estimation. Le tableau des pôles donne ceux de toute la boucle : les pôles de la commande et ceux de l’observateur ensemble (le principe de séparation). Le panneau **Observateur** donne le gain L, les pôles, l’erreur d’estimation à la fin et la fonction de transfert du correcteur qui utilise l’estimation. Les pôles de l’observateur se déplacent à la souris : les × bleus.

En dessous, le panneau trace l’erreur d’estimation e = x − x̂ de chaque état en fonction du temps. Pour un observateur d’ordre plein, elle suit ė = (A − LC)e : elle tend vers zéro avec les pôles de l’observateur, quelles que soient la commande et l’entrée (avec du bruit ou une erreur de modèle, elle ne tend pas vers zéro). Avec une commande, la ligne **Séparation** vérifie que les pôles de toute la boucle sont ceux de la commande et ceux de l’observateur, de sorte que les deux se conçoivent séparément.

<!-- shot: observer -->
![Estimation de l’observateur](img/observer.fr.png)

### 6.6 Commande numérique

Cochez **Commande numérique › Échantillonner avec un bloqueur d’ordre zéro** : le correcteur mesure aux instants d’échantillonnage t = kT, calcule l’entrée et la maintient jusqu’à l’échantillon suivant, tandis que le procédé évolue en temps continu.

- **Période d’échantillonnage T**.
- **Conception** : **En temps continu, puis échantillonné** (les pôles ou K de la conception en temps continu, tels quels) ou **Pour le modèle à temps discret (pôles en z)** (pôles écrits en z, 0 pour la commande à réponse pile ; LQR avec le coût Σ(xᵀQx + uᵀRu) ; observateur prédicteur d’ordre plein). Changer de conception réécrit les pôles entre s et z par z = e^{sT}.
- **Retard d’un échantillon** : l’entrée calculée est appliquée à l’échantillon suivant.
- **Résolution de la conversion A/N** : la sortie mesurée est arrondie à ses pas.

Le panneau **Commande numérique** donne A_d, B_d, le plan z avec le cercle unité (les valeurs propres de A_d et les pôles de la boucle échantillonnée) et la fonction de transfert discrète. La boucle est stable quand tous les pôles sont à l’intérieur du cercle unité. Avec une conception en temps continu, la réponse temporelle trace aussi la réponse de la commande en temps continu. **Équations de mise à jour du correcteur** écrit le correcteur comme un programme C ou Python (**Copier**).

<!-- shot: digital -->
![Panneau de la commande numérique](img/digital.fr.png)

### 6.7 Plusieurs entrées et plusieurs sorties

Pour un système à plusieurs entrées ou sorties (le système à quatre réservoirs, ou des matrices), le panneau **Fonction de transfert** donne la matrice de transfert G(s), et le panneau **Pôles et zéros** son gain statique G(0) et la matrice des gains relatifs Λ : une diagonale proche de 1 signifie peu d’interaction, des éléments hors diagonale éloignés de 0 et de 1 une forte interaction. Le placement de pôles est comme en 6.1, les asservissements comme en 6.3.

<!-- shot: mimo -->
![Matrice de transfert du système à quatre réservoirs](img/mimo.fr.png)

### 6.8 Spécifications de conception

Écrivez les spécifications dans **Système › Cahier des charges** et voyez leur vérification dans le panneau **Analyse et conception › Cahier des charges** (une spécification laissée vide n’est pas vérifiée).

| Spécification | Ce qui est mesuré |
| --- | --- |
| Dépassement ≤ (%), temps de montée ≤ (s), temps de réponse ≤ (s) | Dans un asservissement, la réponse de la sortie suivie (avant le début de la perturbation) ; sinon, la réponse indicielle de l’entrée vers la sortie choisie dans le panneau **Fonction de transfert** (celle de la boucle fermée avec une commande) |
| Erreur \|r − y\| à la fin ≤ | L’erreur de l’asservissement au temps final |
| Plus grand \|u\| ≤ | Toutes les entrées dans la réponse affichée |
| Amortissement ζ ≥ | Le plus petit amortissement des pôles de la boucle fermée (de toute la boucle avec un observateur ; ramenés par s = ln z / T en commande numérique) |
| Partie réelle ≤ −σ | La plus grande partie réelle des mêmes pôles |

Le panneau donne chaque valeur avec ✓ ou ✗, et si toutes sont satisfaites. Le graphique des valeurs propres de **Pôles et zéros** trace en pointillés verts la frontière de la région que ζ et σ permettent (deux demi-droites issues de l’origine et une verticale), et la réponse temporelle d’un asservissement trace aussi en pointillés le niveau du plus grand dépassement permis et le temps de réponse quand elle trace les sorties.

### 6.9 Pôles dominants (approximation du second ordre)

Le panneau **Analyse et conception › Pôles dominants (approximation du second ordre)** montre les pôles de la boucle fermée (sans commande, les valeurs propres de A) les plus proches de l’axe imaginaire comme pôles dominants (une paire complexe avec ζ et ωn, ou un pôle réel avec sa constante de temps τ), et met le dépassement, l’instant du pic, le temps de réponse (2 %) et le temps de montée (10–90 %) que prédisent les formules du système du second ordre ωn²/(s² + 2ζωn s + ωn²) (ou du premier ordre) à côté de ceux de la réponse (celle qui sert à mesurer les spécifications, 6.8). Il indique que l’approximation vaut quand les autres pôles sont au moins 5 fois plus loin que la partie réelle des pôles dominants, qu’elle est grossière entre 2 et 5 fois, et qu’elle ne vaut pas en deçà ; les zéros ne sont pas pris en compte. Le graphique trace la réponse et l’approximation, toutes deux de valeur finale 1.

En dessous, **Pôles à partir de ζ et ωn** donne la paire dominante −ζωn ± jωn√(1 − ζ²) et les autres pôles nécessaires à la commande (réels, en −5σ, −6σ, …). **À partir du cahier des charges** prend ζ du dépassement et ωn du temps de réponse qui y sont écrits. **Placer ces pôles** les écrit comme pôles du retour d’état (en passant au retour d’état s’il n’y a pas encore de commande, en z = e^{sT} pour une conception sur le modèle à temps discret).

### 6.10 Lieu des pôles quand un paramètre varie

Le panneau **Graphiques › Lieu des pôles quand un paramètre varie** trace en points les pôles de la boucle fermée (sans commande, les valeurs propres de A) quand un paramètre varie de 1/100 à 100 fois sa valeur actuelle (l’équivalent du lieu des racines paramétrique de SigmaOmega). Les points sont pâles pour les petites valeurs et foncés pour les grandes ; les pôles actuels sont des × rouges. **Paramètre** propose trois sortes :

- **Gain K × k** : le K conçu (et le gain de l’intégrateur d’un asservissement avec intégrateur) multiplié par k, la conception étant gardée
- **Pondération R × ρ (LQR)** : le R du LQR multiplié par ρ, reconçu pour chaque ρ (un R plus petit économise moins l’entrée et déplace les pôles vers la gauche)
- les paramètres du modèle d’exemple : le correcteur est gardé et un paramètre du procédé change (la robustesse de la conception)

Pointez le lieu pour lire sous le graphique la valeur (le facteur) et ses pôles ; cliquez pour mettre la valeur dans les réglages (K × k comme K avec **Saisir K**, R × ρ comme R, un paramètre du modèle comme sa valeur). En commande numérique, il trace les pôles dans le plan s de la conception en temps continu.

### 6.11 Balayage de paramètre

Le panneau **Analyse et conception › Balayage de paramètre** donne jusqu’à 8 valeurs à un paramètre et exécute les réglages pour chacune, pour les comparer (l’équivalent du balayage de paramètre de SigmaOmega). **Paramètre** propose les mêmes sortes que le lieu des pôles (6.10) : écrivez dans **Valeurs**, séparés par des virgules, les facteurs de **Gain K × k** et de **Pondération R × ρ (LQR)** (de la valeur actuelle) ou les valeurs d’un paramètre du modèle d’exemple (au début 0,5, 1, 2 et 4 fois sa valeur actuelle).

Le graphique trace la réponse temporelle de la sortie ou de l’entrée choisie dans **Afficher** pour chaque valeur dans sa couleur, et le tableau donne pour chaque valeur les pôles, la stabilité, le dépassement et le temps de réponse (de la réponse qui sert à mesurer les spécifications, 6.8), le plus grand |u| et si toutes les spécifications sont satisfaites (✓/✗ ; — sans spécification). La ligne de la valeur actuelle porte (actuel). Un clic sur une ligne met sa valeur dans les réglages (comme un clic sur le lieu des pôles). Le paramètre et les valeurs appartiennent au panneau : ils ne sont pas gardés dans les réglages ni dans le lien.

## 7. Écrire les entrées : résumé

| Champ | Écriture | Exemple |
|---|---|---|
| Matrices A, B, C, D, K | Espaces ou virgules dans une ligne, points-virgules entre les lignes | `[0 1; -2 -3]` |
| Vecteurs x(0), x̂(0) | Ligne ou colonne | `[1; 0]`, `[1 0]` |
| Pôles | Séparés par des virgules ; ± pour une paire conjuguée ; z en conception à temps discret | `-2, -3, -1±2j`, `0.5, 0` |
| Poids Q, R | Matrice, ou ligne des éléments diagonaux | `[1 10 1 1]`, `[0.1]` |
| Poids g | Un élément par entrée | `[1 2]` |
| Nombres | Peuvent être des expressions | `2*pi`, `sqrt(2)`, `1e-3` |

## 8. Tâches de conception et exercices d’autocontrôle

### 8.1 Les tâches

Choisissez une sorte de **Exercice de conception** dans **Exercices** dans la barre d’outils : le procédé et les conditions de la tâche sont réglés aussitôt, et le panneau **Exercice de conception** apparaît. Son **Numéro** change le numéro, et un nouveau numéro règle la tâche de ce numéro. Chaque numéro tire au hasard les paramètres du procédé et les conditions (consigne, perturbation, état initial, bruit, période d’échantillonnage), et le même numéro donne toujours la même tâche : donnez un numéro à chaque étudiant, et chacun reçoit sa propre tâche.

| Tâche | But | Exigences | Manuel |
|---|---|---|---|
| Asservissement avec intégrateur d’un moteur à courant continu | La vitesse angulaire suit une consigne en échelon et rejette une perturbation en échelon | Asservissement intégral | Chap. 8 |
| Retour d’état avec un observateur | Ramener à 0 un masse-ressort-amortisseur dont seule la position est mesurée, avec du bruit | Retour d’état et observateur | Chap. 9, 10 |
| Pendule inversé sur chariot (asservissement avec intégrateur) | Amener le chariot à une position en gardant le pendule vertical ; le modèle avant linéarisation doit aussi satisfaire les spécifications | Asservissement intégral suivant x | Chap. 8, 11 |
| Commande numérique d’un moteur à courant continu | La première tâche avec un correcteur numérique ayant un retard d’un échantillon | Asservissement intégral, commande numérique | Chap. 13 |

### 8.2 Faire une tâche

1. Choisissez une tâche dans **Exercices** et, si besoin, changez le **Numéro** dans le panneau **Exercice de conception** : le procédé et les conditions sont réglés, et la commande est effacée.
2. Le panneau **Exercice de conception n : …** donne le problème, les paramètres du procédé et un tableau des exigences et des spécifications.
3. Concevez un correcteur dans les réglages avec les fonctions du chapitre 6. Chaque modification est notée à nouveau : ✓ pour ce qui est satisfait, ✗ sinon. Quand tout est satisfait, le panneau indique « Toutes les exigences et le cahier des charges sont satisfaits. ».

Toutes les spécifications sont des bornes supérieures :

| Spécification | Comment elle est mesurée |
|---|---|
| Dépassement (%) | Le dépassement de la sortie suivie, par rapport à sa valeur finale (avant le début de la perturbation) |
| Temps de réponse (2 %) (s) | L’instant après lequel elle reste à ±2 % de la valeur finale (avant le début de la perturbation) |
| Plus grand |u| | La plus grande valeur absolue de l’entrée sur toute la réponse |
| Erreur |r − y| à la fin | L’écart entre la consigne et la sortie au temps final |
| Plus grand |θ| (rad) | La plus grande valeur absolue de l’angle du pendule |
| Temps jusqu’à ce que |x| reste à moins de 5 % de x(0) (s) | L’instant après lequel \|x\| ≤ 0,05 \|x(0)\| est vrai |

Si les paramètres du procédé ou les conditions de la tâche (entrée, perturbation, état initial, bruit, temps final, échantillonnage) sont changés, le panneau le dit et la tâche n’est pas satisfaite. **Commencer l’exercice** les règle de nouveau (et efface la commande). Pour quitter la tâche, choisissez **Aucun (pas d’exercice)** dans **Exercices**.

### 8.3 Conception de référence

**Conception de référence** dans le panneau **Exercice de conception** remplace votre conception par une conception qui satisfait la tâche (placement de pôles ou LQR, avec un observateur ou l’échantillonnage quand la tâche le demande). Les spécifications sont la performance de cette conception de référence plus une petite marge, si bien que toute tâche peut être satisfaite. Ce n’est qu’une réponse parmi d’autres : changez les pôles ou les poids pour trouver une conception qui satisfait les spécifications avec plus de marge, ou avec un plus petit \|u\|.

<!-- shot: task -->
![Panneau d’une tâche de conception](img/task.fr.png)

### 8.4 En classe

- Donnez une sorte de tâche et un numéro. Les étudiants remettent leur conception avec **Copier le lien** ou **Enregistrer dans un fichier** du menu **Fichier** : le lien ou le fichier contient la tâche (sorte et numéro) et toute la conception, et l’ouvrir affiche la même note.
- La notation se fait dans le navigateur ; aucune note n’est enregistrée ni envoyée nulle part.

### 8.5 Exercices d’autocontrôle

Choisissez une sorte sous **Exercice d’autoévaluation** dans **Exercices** : le panneau **Exercice d’autoévaluation** apparaît. Contrairement à une tâche de conception, les réglages ne changent pas (un exercice et une tâche de conception ne peuvent pas être choisis ensemble : choisir l’un retire l’autre).

| Sorte | Problème | Réponses |
| --- | --- | --- |
| Linéarisation autour d’un équilibre | ẍ + cẋ + a sin x = bu et un équilibre (x = 0 ou π) | a₂₁, a₂₂ de A et b₂ de B du système linéarisé |
| L’exponentielle de matrice et la réponse libre | A 2 × 2, x(0), un instant t | x₁(t), x₂(t) de x(t) = e^(At)x(0) |
| Valeurs propres et stabilité | A 2 × 2 | Valeurs propres (séparées par des virgules, dans n’importe quel ordre), asymptotiquement stable ou non (1/0) |
| Fonction de transfert d’une équation d’état | A, B, C | b₁, b₀, a₁, a₀ de G(s) = (b₁s + b₀)/(s² + a₁s + a₀) |
| Performances d’un système du second ordre | ζ, ωₙ | Dépassement M_p (%), instant du pic t_p, temps de réponse t_s ≈ 4/(ζωₙ) |
| Commandabilité et observabilité | A, B, C | Rangs de [B AB] et [C; CA] |
| Placement de pôles par retour d’état | A, B = (0 1)ᵀ, pôles voulus | K = (k₁ k₂) |
| Gains d’un asservissement avec intégrateur | ẋ = ax + bu, y = x, pôles voulus | k, k_I de u = −kx + k_I z |
| Gain d’un observateur | A, C = (1 0), pôles voulus | L = (l₁, l₂)ᵀ |
| Pôles de la boucle avec un observateur | A, B, C, K, L | Les pôles de toute la boucle (quatre) |
| LQR d’un système du premier ordre | ẋ = ax + bu, q, r | Solution P de l’équation de Riccati, gain K, pôle de la boucle fermée |
| Discrétisation avec un bloqueur d’ordre zéro | ẋ = ax + bu, T | a_d, b_d |
| Stabilité d’un système à temps discret | A 2 × 2, T | Valeurs propres de A_d = e^(AT), asymptotiquement stable ou non (1/0) |
| Commande à réponse pile | ẋ₁ = x₂, ẋ₂ = bu, T | K = (k₁ k₂) qui place les deux pôles en 0 |
| Matrice des gains relatifs | Matrice des gains statiques G(0) | λ₁₁, λ₁₂, l’appariement avec moins d’interaction (1/2) |

1. Le numéro donne le problème, et le même numéro donne toujours le même problème (de petits entiers, pour qu’il se résolve à la main). Changez-le dans **Numéro**, ou pressez **Nouveau problème** pour un numéro au hasard.
2. Entrez les réponses et pressez **Vérifier** : chaque réponse reçoit ✓ ou ✗, et le nombre de bonnes réponses s’affiche (une réponse décimale est bonne à 1 % près).
3. **Afficher les étapes** montre la résolution pas à pas avec les nombres du problème (**Étape suivante**) ; **Afficher la réponse** montre les bonnes valeurs.
4. **Essayer dans le simulateur** met le système du problème (avec ses pôles, poids ou période d’échantillonnage) dans les réglages et affiche le panneau qui contient la réponse (valeurs propres, fonction de transfert, commandabilité et observabilité, retour d’état, observateur, commande numérique) : comparez la réponse trouvée à la main avec celle du simulateur.

## 9. Enregistrer et partager

- **Fichier › Copier le lien** : un lien dont l’adresse contient les réglages, de la forme `#lang=…&s=…`. L’ouvrir démarre avec les mêmes réglages. Les liens de l’édition Web du manuel ont la même forme.
- **Fichier › Enregistrer dans un fichier**, **Fichier › Ouvrir un fichier** : les réglages dans un fichier JSON.
- **Fichier › Comparer et réinitialiser** : ouvre cette partie dans le panneau des réglages, comme dans SigmaOmega. **Garder la réponse actuelle** garde la réponse temporelle du moment avec l’étiquette écrite au-dessus (vide : **Gardée 1**, **Gardée 2**, …), jusqu’à quatre, la plus ancienne étant abandonnée. La réponse temporelle trace chaque réponse gardée dans son gris, sous la réponse actuelle (états en trait plein, sorties et entrées en pointillés, pour les sortes de séries affichées), avec une entrée dans la légende, pour comparer un changement de gain ou de paramètre avec ce qui précédait. L’étiquette d’une réponse gardée se change dans son champ, **Effacer les réponses gardées** les oublie, et **Valeurs par défaut** remet tous les réglages à leurs premières valeurs. Les réponses gardées ne sont pas enregistrées dans le fichier ni dans le lien.
- **Fichier › Nom et énoncé du scénario** : ouvre cette partie dans le panneau des réglages pour écrire le **Nom** et la **Énoncé** du scénario (une ligne vide sépare les paragraphes). Quand l’un n’est pas vide, ils s’affichent dans une bannière en haut de la page, au-dessus des réglages et des panneaux. Ils sont gardés avec les réglages dans le fichier et le lien, si bien qu’un scénario avec son problème se donne aux étudiants en fichier ou en lien. **Modifier** dans la bannière ouvre cette partie, **×** masque la bannière (elle revient quand le nom ou la tâche change), et **Effacer le nom et l’énoncé** efface les deux.
- **Fichier › Valeurs par défaut** : tous les réglages reviennent à leurs premières valeurs (le nom et la tâche sont aussi effacés).
- **Fichier › Exporter les résultats** : les résultats des réglages actuels dans un fichier.
  - **Réponse temporelle (CSV)** : le temps t et une colonne pour chaque état x, sortie y et entrée u (marquée `x:symbole`) ; avec un asservissement, la consigne r et la perturbation d ; avec un observateur, l’estimation x̂ ; avec un modèle non linéaire, la sortie avant linéarisation. Un tableur l’ouvre tel quel (UTF-8 avec BOM).
  - **Valeurs propres et pôles (CSV)** : les valeurs propres de A, les pôles de la boucle fermée, de l’observateur, de toute la boucle et les pôles en z de la commande numérique, avec parties réelle et imaginaire, |λ|, ζ et ωn.
  - **Réponse fréquentielle (CSV)** : la pulsation ω (rad/s), le gain (dB) et la phase (°) de ce que montre le panneau **Réponse fréquentielle (diagramme de Bode)** (procédé, boucle fermée ou boucle), une ligne par fréquence du graphique.
  - **Schéma-bloc (PNG)**, **Schéma-bloc (SVG)** : le schéma-bloc des réglages en image (PNG en taille double sur fond blanc, ou SVG agrandissable sans perte), que son panneau soit affiché ou non.
  - **Matrices (MATLAB/Octave)**, **Matrices (Python/NumPy)** : A, B, C, D, x(0) et les K, Kz, Nm, L, Q, R, P de la conception et Ts, Ad, Bd, Kd, Ld de la commande numérique (ceux qui sont utilisés) sous forme de script.
- **Un graphique en PNG** : quand le pointeur est sur un graphique, un bouton **PNG** apparaît en haut à droite (3.3). Il enregistre le graphique en image PNG sur fond blanc.
- Dans un artefact, le visualiseur demande avant d’enregistrer un fichier.
- Choisissez la langue dans l’en-tête ; les réglages sont conservés.

## 10. Le manuel

Chaque chapitre de *Hands-On Modern Control* a des encadrés « essayez dans LambdaPhi » ; dans l’édition Web, ils ont un lien qui ouvre LambdaPhi avec leurs réglages.

| Manuel | Fonctions de LambdaPhi |
|---|---|
| Chap. 1–3 | Systèmes d’exemple, matrices, réponse temporelle, plan de phase, valeurs propres |
| Chap. 4 | Fonction de transfert, réalisations sous forme canonique |
| Chap. 5, 6 | Commandabilité et observabilité, formes canoniques |
| Chap. 7 | Retour d’état, placement de pôles |
| Chap. 8 | Asservissements, perturbation, erreur de modèle, tâches de conception |
| Chap. 9, 10 | Observateurs, système complet, bruit de mesure |
| Chap. 11 | LQR |
| Chap. 12, 13 | Échantillonnage, commande numérique |
| Chap. 14 | Plusieurs entrées et plusieurs sorties |
