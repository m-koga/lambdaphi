<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# LambdaPhi – Benutzerhandbuch

Simulator für moderne Regelungstechnik

<!-- BEGIN:version -->
**Version 1.34.2** (2026-12-24)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | Deutsch | [Español](manual.es.md) | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> Dieses Handbuch ist das, das die Schaltfläche **Hilfe** des Simulators öffnet. Die Namen auf dem Bildschirm sind die der deutschen Seite. Die Bildschirmfotos stehen nur in der auf GitHub angezeigten Fassung.

## Inhalt

<!-- BEGIN:toc -->
- [1. Einführung](#1-einführung)
  - [1.1 Was ist LambdaPhi?](#11-was-ist-lambdaphi)
  - [1.2 Was man braucht](#12-was-man-braucht)
  - [1.3 Wie Namen geschrieben werden](#13-wie-namen-geschrieben-werden)
- [2. Schnellstart](#2-schnellstart)
- [3. Der Bildschirm](#3-der-bildschirm)
  - [3.1 Kopfzeile und Werkzeugleiste](#31-kopfzeile-und-werkzeugleiste)
  - [3.2 Einstellungsfeld](#32-einstellungsfeld)
  - [3.3 Felder](#33-felder)
  - [3.4 Felder verschieben und ihre Größe ändern](#34-felder-verschieben-und-ihre-größe-ändern)
- [4. Das System einstellen](#4-das-system-einstellen)
  - [4.1 Beispielsysteme](#41-beispielsysteme)
  - [4.2 Matrizen schreiben](#42-matrizen-schreiben)
  - [4.3 Eine Übertragungsfunktion eingeben](#43-eine-übertragungsfunktion-eingeben)
  - [4.4 Anfangszustand, Führungsgröße (Eingang) und Endzeit](#44-anfangszustand-führungsgröße-eingang-und-endzeit)
- [5. Die Felder lesen](#5-die-felder-lesen)
  - [5.1 Zeitantwort und Bewegung](#51-zeitantwort-und-bewegung)
  - [5.2 Phasenebene](#52-phasenebene)
  - [5.3 Eigenwerte und Stabilität](#53-eigenwerte-und-stabilität)
  - [5.4 Übertragungsfunktion](#54-übertragungsfunktion)
  - [5.5 Steuerbarkeit und Beobachtbarkeit](#55-steuerbarkeit-und-beobachtbarkeit)
  - [5.6 Moden](#56-moden)
  - [5.7 Frequenzgang (Bode-Diagramm)](#57-frequenzgang-bode-diagramm)
  - [5.8 Rechenschritte (von Hand)](#58-rechenschritte-von-hand)
  - [5.9 Koordinatenwechsel x = Tz](#59-koordinatenwechsel-x--tz)
  - [5.10 Ljapunow-Funktion V(x) = xᵀPx](#510-ljapunow-funktion-vx--xᵀpx)
- [6. Die Regelung entwerfen](#6-die-regelung-entwerfen)
  - [6.1 Zustandsrückführung und Polvorgabe](#61-zustandsrückführung-und-polvorgabe)
  - [6.2 Optimale Regelung (LQR)](#62-optimale-regelung-lqr)
  - [6.3 Folgeregelungen](#63-folgeregelungen)
  - [6.4 Störung und Modellfehler](#64-störung-und-modellfehler)
  - [6.5 Beobachter](#65-beobachter)
  - [6.6 Digitale Regelung](#66-digitale-regelung)
  - [6.7 Mehrere Eingänge und mehrere Ausgänge](#67-mehrere-eingänge-und-mehrere-ausgänge)
  - [6.8 Entwurfsspezifikationen](#68-entwurfsspezifikationen)
  - [6.9 Dominante Pole (Näherung zweiter Ordnung)](#69-dominante-pole-näherung-zweiter-ordnung)
  - [6.10 Polortskurve bei Änderung eines Parameters](#610-polortskurve-bei-änderung-eines-parameters)
  - [6.11 Parametervariation](#611-parametervariation)
- [7. Eingaben schreiben: Übersicht](#7-eingaben-schreiben-übersicht)
- [8. Entwurfsaufgaben und Selbstkontrollübungen](#8-entwurfsaufgaben-und-selbstkontrollübungen)
  - [8.1 Die Aufgaben](#81-die-aufgaben)
  - [8.2 Eine Aufgabe bearbeiten](#82-eine-aufgabe-bearbeiten)
  - [8.3 Referenzentwurf](#83-referenzentwurf)
  - [8.4 In der Lehrveranstaltung](#84-in-der-lehrveranstaltung)
  - [8.5 Selbstkontrollübungen](#85-selbstkontrollübungen)
- [9. Speichern und teilen](#9-speichern-und-teilen)
- [10. Das Lehrbuch](#10-das-lehrbuch)
<!-- END:toc -->

## 1. Einführung

### 1.1 Was ist LambdaPhi?

LambdaPhi (λΦ: der Eigenwert λ und die Transitionsmatrix Φ) ist ein Simulator für Zustandsgleichungen, der im Browser läuft. Man wählt ein System

dx/dt = A x + B u,   y = C x + D u

aus Beispielen (Gleichstrommotor, Feder-Masse-Dämpfer, inverses Pendel auf einem Wagen, Vier-Tank-System) oder schreibt die Matrizen A, B, C, D und sieht seine Antwort, seine Eigenwerte, seine Übertragungsfunktion, seine Steuerbarkeit und Beobachtbarkeit. Man entwirft eine Zustandsrückführung (Polvorgabe und LQR), Folgeregelungen, Beobachter, digitale Regelungen und die Regelung von Mehrgrößensystemen und sieht sofort die Antwort. Entwurfsaufgaben stellen zu jeder Nummer eine andere Aufgabe und bewerten, ob ein Entwurf die Spezifikationen erfüllt.

Er wurde für eine Vorlesung über moderne Regelungstechnik und das Lehrbuch *Hands-On Modern Control* gemacht und ist die Schwester-App von SigmaOmega, dem Simulator der klassischen Regelungstechnik.

### 1.2 Was man braucht

Eine einzige HTML-Datei, die ohne Installation in einem aktuellen Chrome, Edge, Firefox oder Safari läuft. Alles wird im Browser berechnet; die Einstellungen werden nirgendwohin gesendet. Die Links der Web-Ausgabe des Lehrbuchs öffnen den Simulator mit den Einstellungen eines Beispiels oder einer Aufgabe. Die Formeln in den Feldern (Matrizen, Übertragungsfunktionen, …) werden mit MathJax gesetzt, wenn das Netz erreichbar ist, sonst als Text gezeigt.

### 1.3 Wie Namen geschrieben werden

Namen, die auf dem Bildschirm stehen, sind **fett** geschrieben. Einträge der Einstellungen werden als „Unterüberschrift › Eintrag“ geschrieben (zum Beispiel **Regelung › Art**) oder als „Gruppe › Eintrag“ in einer Gruppe ohne Unterüberschrift (zum Beispiel **Störung › Art**).

## 2. Schnellstart

1. Wählen Sie **Inverses Pendel auf einem Wagen** in **Art › Modell**, schreiben Sie `[0; 0.1; 0; 0]` in **Anfangszustand › x(0)**, zeigen Sie mit **Systemaufbau** **Führungsgröße (Eingang)** an und wählen Sie **Keine (Antwort ohne Eingang)** in **Art**: Das Pendel startet um 0,1 rad geneigt.
2. Sehen Sie sich die **Zeitantwort** und die **Animation** an: Die aufrechte Lage ist instabil, und das Pendel fällt. **Pole und Nullstellen** zeigt einen Eigenwert von A mit positivem Realteil.
3. Zeigen Sie mit **Systemaufbau** den **Regler** an, wählen Sie **Zustandsrückführung u = −Kx + v** in **Regelung › Art** und schreiben Sie `-2, -3, -2±1j` in **Pole**. Die Verstärkung K, die die Pole des geschlossenen Kreises dorthin legt, wird berechnet, und das Pendel richtet sich wieder auf.
4. Gehen Sie zurück zu **Strecke** (**Systemaufbau**) und kreuzen Sie **Art › Mit dem Modell vor der Linearisierung vergleichen** an, um die Antwort der Bewegungsgleichungen selbst gepunktet zu zeichnen. Neigen Sie das Pendel stärker, um zu sehen, wo sie vom linearen Modell abweicht.
5. **Datei › Link kopieren** gibt einen Link, der diese Einstellungen öffnet.

<!-- shot: overview -->
![Freie Antwort des inversen Pendels](img/overview.de.png)

## 3. Der Bildschirm

### 3.1 Kopfzeile und Werkzeugleiste

Die Kopfzeile trägt den Namen, die Sprachwahl (die zehn Sprachen von SigmaOmega: 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; dieses Handbuch ist in jeder von ihnen geschrieben) und die Version (auf einem Telefon nur Name und Sprache). Die Schaltflächen der Werkzeugleiste:

| Schaltfläche | Was sie tut |
|---|---|
| **Datei** | Menü: **Datei öffnen** (öffnet die Einstellungen einer gespeicherten Datei), **In Datei speichern** (speichert die Einstellungen in einer JSON-Datei), **Link kopieren** (kopiert einen Link, dessen Adresse die Einstellungen enthält), **Name und Aufgabe des Szenarios** (Kapitel 9), **Vergleichen und zurücksetzen** (hält Antworten zum Vergleich fest; Kapitel 9), **Auf Standardwerte zurücksetzen** (setzt alle Einstellungen auf ihre ersten Werte zurück) und **Ergebnisse exportieren** (Zeitantwort, Eigenwerte und Pole, Frequenzgang, Blockschaltbild und Matrizen in Dateien; Kapitel 9) |
| **Diagramme** | Wählt die anderen angezeigten Felder: **Blockschaltbild**, **Zustandsgleichung**, **Übertragungsfunktion**, **Zeitantwort**, **Frequenzgang (Bode-Diagramm)**, **Phasenebene**, **Animation** und **Polortskurve bei Änderung eines Parameters** (die Liste bleibt offen, während Sie mehrere wählen). Zu Beginn werden nur **Zeitantwort**, **Blockschaltbild** und **Zustandsgleichung** gezeigt. Ein Feld, das die Einstellungen nicht verwenden, erscheint nur, wenn es verwendet wird. Die gewählten Felder werden im Link und in der Datei gehalten, und **Auf Standardwerte zurücksetzen** bringt die ersten zurück. Die Felder der Übungen stehen nicht in diesem Menü: Eine in **Übungen** gewählte Übung zeigt ihr Feld |
| **Systemaufbau** | Wählt den im Einstellungsfeld gezeigten Teil (Regelstrecke, Regler, Führungsgröße (Eingang), Störung, Messrauschen, Stellgrößenbegrenzung, Entwurfsspezifikationen) (3.2) |
| **Analyse und Entwurf** | Wählt die Felder für Analyse und Entwurf: **Pole und Nullstellen**, **Moden (Eigenbewegungen)**, **Steuerbarkeit und Beobachtbarkeit**, **Zustandsrückführung**, **Beobachter**, **Digitale Regelung**, **Entwurfsvorgaben**, **Dominante Pole (Näherung 2. Ordnung)**, **Parametervariation**, **Koordinatentransformation x = Tz**, **Ljapunow-Funktion V(x) = xᵀPx** und **Rechenschritte (von Hand)** (die Liste bleibt offen, während Sie mehrere wählen). Ein Feld, das die Einstellungen nicht verwenden, erscheint nur, wenn es verwendet wird |
| **Übungen** | Menü: die Selbstkontrollübungen (fünfzehn Arten) und die Entwurfsaufgaben (vier Arten) unter Überschriften, die in der Reihenfolge der Kapitel des Lehrbuchs nummeriert sind (**1. Modelle und ihre Lösungen** bis **9. Entwurfsaufgaben**); wählen Sie eine oder **Keine (keine Übung)**. In einem kleinen Fenster gibt es weniger Spalten, und der Rest rollt; eine Entwurfsaufgabe stellt ihre Regelstrecke und Bedingungen ein (die Regelung wird gelöscht) und zeigt das Feld **Entwurfsaufgabe**, eine Selbstkontrollübung zeigt das Feld **Selbsttest-Übung** (Kapitel 8) |
| **Ansicht** | Menü: die Anordnungen **1 Spalte**, **2 Spalten** und **Nebeneinander** und **Anordnung zurücksetzen** (setzt Anordnung und Größe der Felder sowie die Breite der Einstellungen auf den ersten Zustand zurück) (3.4) |
| **Hilfe** | Öffnet dieses Handbuch |

### 3.2 Einstellungsfeld

Wie in SigmaOmega klappt **≪** im Band über den Einstellungen diese zu einer schmalen Schaltfläche **≫ Einstellungen** zusammen (die Felder werden breiter), und diese Schaltfläche zeigt sie wieder; **⇔** verbreitert sie auf die halbe Fensterbreite, ein zweiter Klick gibt ihnen ihre erste Breite zurück. Bei zusammengeklappten Einstellungen zeigt auch die Wahl eines Teils in **Systemaufbau** oder ein Klick auf einen Teil des Blockschaltbilds die Einstellungen an. Das Einstellungsfeld links zeigt einen der Teile des Regelsystems; wie in SigmaOmega wählt man ihn mit **Systemaufbau** in der Werkzeugleiste: **Strecke** (mit den Unterüberschriften **System**, **Anfangszustand** und **Simulierte Strecke**), **Regler** (**Regelung**, **Beobachter**, **Digitale Regelung**), **Führungsgröße (Eingang)**, **Störung**, **Messrauschen** und **Stellgrößenbegrenzung**. Zu Beginn wird **Strecke** gezeigt. Der gezeigte Teil wird auch im Link und in der Datei gehalten, und ein Klick auf einen Teil des Blockschaltbilds zeigt seinen Teil der Einstellungen. Wie lange die Antwort berechnet wird (die Endzeit), stellt man im Feld **Zeitantwort** ein. Bei jeder Änderung wird alles neu berechnet. Kann ein Ausdruck oder eine Matrix nicht gelesen werden, steht der Grund rot darunter.

### 3.3 Felder

Die Felder rechts; einige erscheinen mit der Funktion, die sie verwendet.

| Feld | Was es zeigt |
|---|---|
| **Entwurfsaufgabe n: …** | Die Nummer der Entwurfsaufgabe, die Schaltflächen **Aufgabe starten** und **Referenzentwurf**, die Aufgabe, die Anforderungen und Spezifikationen mit ihrer Bewertung (Kapitel 8) |
| **Selbsttest-Übung n: …** | Die Nummer der Selbstkontrollübung, die Aufgabe, die Antwortfelder, Prüfen, die Schritte, Im Simulator ausprobieren (8.5) |
| **Entwurfsvorgaben** | Jede Entwurfsspezifikation mit ihrem Wert und ✓ oder ✗, und ob alle erfüllt sind (6.8) |
| **Polortskurve** | Die Pole, wenn sich ein Parameter von 1/100 bis 100 mal seinem Wert ändert, der gezeigte Wert, ein Klick setzt ihn in die Einstellungen (6.10) |
| **Parametervariation** | Die Antworten für mehrere Werte eines Parameters zusammen gezeichnet, und eine Tabelle der Pole, der Stabilität, des Überschwingens, der Einschwingzeit, des größten \|u\| und der Spezifikationen; ein Klick auf eine Zeile setzt ihren Wert in die Einstellungen (6.11) |
| **Dominante Pole (Näherung 2. Ordnung)** | Die dominanten Pole, die Werte nach den Formeln und an der Antwort gemessen, ob die Näherung gilt, Pole aus ζ und ωn (6.9) |
| **Zeitantwort** | Zustände, Ausgänge und Eingänge über der Zeit; die Kästchen darüber wählen, was gezeichnet wird |
| **Animation** | Ein Bild des sich bewegenden Beispielsystems; **Abspielen** und der Schieberegler bewegen die Zeit |
| **Blockschaltbild** | Das Blockschaltbild des ganzen Systems: die Regelstrecke (A, B, C, D), der Regler (Zustandsrückführung, Beobachter), die Führungsgröße, die Störung, das Rauschen und das Halteglied nullter Ordnung. Nur die von den Einstellungen verwendeten Teile werden gezeichnet; bei digitaler Regelung steht der Regler in einem gestrichelten Rahmen. Ein Klick auf einen Teil zeigt seine Einstellungen |
| **Phasenebene** | Die Trajektorie zweier Zustände (gewählt in **Horizontal** und **Vertikal**) |
| **Pole und Nullstellen** | In einer komplexen Ebene die Eigenwerte von A (mit Regelung die Pole des geschlossenen Kreises) und die Nullstellen der gewählten Übertragungsfunktion; eine Tabelle der Eigenwerte mit der Stabilität und eine der Nullstellen |
| **Frequenzgang (Bode-Diagramm)** | Betrag und Phase der Regelstrecke, des geschlossenen Kreises oder des Kreises, mit Amplituden- und Phasenreserve des Kreises (5.7) |
| **Moden** | Eine Tabelle der Eigenwerte, Eigenvektoren und Koeffizienten; die Bewegung in jeder Mode und ihre Summe; x(0) auf einen Eigenvektor gelegt (5.6) |
| **Zustandsrückführung** | Die Verstärkung K, das charakteristische Polynom des geschlossenen Kreises, das größte \|u\|, die Messwerte einer Folgeregelung, P und die Kosten des LQR |
| **Beobachter** | Die Beobachterverstärkung L, seine Pole, der Schätzfehler |
| **Digitale Regelung** | A_d, B_d, die z-Ebene, die z-Übertragungsfunktion, der Regler als Programm |
| **Übertragungsfunktion** | Nur die Übertragungsfunktion von einem Eingang zu einem Ausgang; bei mehreren Ein- und Ausgängen auch die Übertragungsmatrix |
| **Steuerbarkeit und Beobachtbarkeit** | Die Ränge der Steuerbarkeits- und der Beobachtbarkeitsmatrix, der Test für jeden Eigenwert, die Normalformen |
| **Zustandsgleichung** | Die verwendeten A, B, C, D |

Alle Diagramme werden gleich bedient:

- **Zoomen**: Drehen Sie das Mausrad über einem Diagramm (um den Zeiger; <kbd>Shift</kbd>: nur waagerecht, <kbd>Alt</kbd>: nur senkrecht; die komplexe Ebene und die Phasenebene behalten auf beiden Achsen denselben Maßstab).
- **Verschieben**: Ziehen Sie das Diagramm (im Eigenwertdiagramm wird stattdessen ein gegriffener Pol verschoben).
- **Ganzes Diagramm**: Doppelklicken Sie darauf. Ein gezoomter Bereich bleibt bei geänderten Einstellungen erhalten, bis das ganze Diagramm wieder gezeigt wird.
- **Schaltflächen**: Steht der Zeiger über einem Diagramm, erscheinen oben rechts **＋**, **−**, **Einpassen** und **PNG** (als Bild speichern; Kapitel 9). **Einpassen** ist hervorgehoben, solange das Diagramm gezoomt ist.
- **Tooltip**: Der Zeiger nahe einem Punkt einer Kurve oder einem Pol × zeigt seine Werte (waagerechte und senkrechte Achse; in der komplexen Ebene Real- und Imaginärteil) und den Namen der Kurve.

### 3.4 Felder verschieben und ihre Größe ändern

Wie in SigmaOmega lassen sich die Felder verschieben und in der Größe ändern. Sie stehen in Reihen, bis zu vier nebeneinander; in der ersten Anordnung steht das Blockschaltbild oben.

- **Schließen**: Das **×** oben rechts an einem Feld schließt es (wählen Sie es in **Diagramme** oder **Analyse und Entwurf**, um es wieder anzuzeigen).
- **Vorgegebene Anordnungen**: **1 Spalte** (ein Feld pro Reihe), **2 Spalten** (zwei pro Reihe) und **Nebeneinander** (bis zu vier pro Reihe) in **Ansicht**. Das Blockschaltbild steht, wenn es gezeigt wird, in der obersten Reihe, und nicht gezeigte Felder kommen danach. Die Breiten werden angeglichen; die Höhen bleiben.
- **Verschieben**: Ziehen Sie das ⠿ oben links an einem Feld. Neben einem anderen Feld abgelegt, kommt es in dessen Reihe; zwischen zwei Reihen abgelegt (nahe dem oberen oder unteren Rand eines Feldes), bildet es eine eigene Reihe. Eine blaue Linie zeigt, wo es abgelegt wird. Ist ⠿ ausgewählt, verschieben es auch die Pfeiltasten (← → in der Reihe, ↑ ↓ in die Reihe darüber oder darunter).
- **Schmale Bildschirme**: Wird das Fenster schmaler, bleiben die Felder so lange wie möglich rechts von den Einstellungen (zuerst werden die Einstellungen schmaler, bis auf 220 px); bei 640 px Breite oder weniger schaltet ein Band unten zwischen Einstellungen und Diagrammen um.
- **Unter den Einstellungen**: Wie in SigmaOmega legt das **⇤** rechts vom Titel eines Feldes dieses unter das Einstellungsfeld, in dessen Breite. Das ⠿ auf das Einstellungsfeld zu ziehen tut dasselbe, zwischen die Felder, die schon dort sind. Dort bringt **⇥** es an seinen Platz bei den Diagrammen zurück, ebenso wie das Zurückziehen (↑↓ ändern seine Reihenfolge unter den Einstellungen). Bei den Diagrammen bleibt immer mindestens ein Feld (das **⇤** des letzten ist nicht verfügbar). Das Zusammenklappen der Einstellungen verbirgt die Felder darunter. Das Feld der im Menü **Übungen** gewählten Übung (Entwurfsaufgabe oder Selbstkontrollübung) steht allein oben bei den Diagrammen rechts; anderswohin verschoben, bleibt es dort, bis eine andere Übung gewählt wird.
- **In einem eigenen Fenster**: Wie in SigmaOmega verschiebt das **⧉** rechts vom Titel eines Feldes dieses in ein neues Browserfenster; die Teile des Einstellungsfeldes (Regelstrecke, Regler, Führungsgröße, …) werden ebenso mit dem **⧉** oben rechts verschoben und dieses Handbuch mit dem **⧉** in seinem Band (**↩** holt sie zurück). Jedes hinterlässt im Einstellungsfeld einen Hinweis (sichtbar, wenn sein Teil in Systemaufbau gewählt ist) mit Schaltflächen, um das Fenster zu zeigen oder es zurückzuholen. Im neuen Fenster füllt es das Fenster (Breite und Höhe), wird bei geänderten Einstellungen neu gezeichnet, und seine Diagramme lassen sich wie auf der Seite zoomen, verschieben und haben Tooltips. **↩** im Fenster oder das Schließen des Fensters bringt es an seinen Platz zurück (ebenso, wenn es verborgen wird oder die Einstellungen es nicht mehr verwenden). Bei den Diagrammen bleibt immer mindestens ein Feld. Die Fenster schließen mit der Seite; die damals offenen öffnet **Ansicht › Eigene Fenster wieder öffnen** an ihrem Platz wieder (der Browser öffnet vielleicht nur eines pro Klick: wählen Sie es für die übrigen erneut). Eine Meldung sagt es, wenn der Browser Pop-up-Fenster sperrt.
- **Höhe**: Ziehen Sie den unteren Rand eines Feldes, um seine Höhe zu ändern: die der Zeichnung (das Blockschaltbild eingeschlossen) oder des Inhalts eines Feldes mit Text und Tabellen, der innen rollt, wenn er kürzer ist als sein Inhalt.
- **Breite**: Ziehen Sie die Trennlinie zwischen zwei Feldern nebeneinander, um die Breite aufzuteilen. Jedes Feld hat seine Mindestbreite (sein Diagramm oder seine Tabelle bleibt lesbar, oder die Breite seines Inhalts, wenn breiter) und wird nicht schmaler. Ist das Fenster zu schmal, um die Felder einer Reihe in ihrer Mindestbreite aufzunehmen, stellt nur diese Reihe sie untereinander. Beim Verschieben eines Feldes rollt die Seite nahe dem oberen oder unteren Rand des Fensters. Der rechte Rand der Einstellungen oder das **⇔** darüber setzt die Breite der Einstellungen.

Ränder und Trennlinien lassen sich auch mit den Pfeiltasten bewegen, ein Doppelklick gibt die erste Größe zurück; Esc während des Ziehens macht alles rückgängig. Die Anordnung wird für den nächsten Besuch im Browser gehalten; **Ansicht › Anordnung zurücksetzen** bringt die erste zurück. Auf einem schmalen Bildschirm stehen die Felder in einer Spalte.

**Menüleiste**: Die Menüs stehen in der Reihenfolge von SigmaOmega. Jedes Menü zeigt ein Symbol, wenn alle mit Symbol in eine Zeile passen; sonst verschwinden die Symbole, und passen die Namen noch immer nicht, nehmen die Menüs kurze Namen (**System**, **Analyse**, **Diagramme**, **Ansicht**). Im schmalsten Fenster ist **Hilfe** nur noch das Symbol ?.

**Smartphone** (640 px breit oder weniger): Ein Band unten mit **Einstellungen** und **Diagramme** zeigt entweder das Einstellungsfeld oder die Felder. Die Wahl eines Teils in **Systemaufbau** zeigt die Einstellungen, die Wahl eines Feldes in **Diagramme** oder **Analyse und Entwurf** die Diagramme. ⠿ und die Ränder werden nicht gezeigt.

## 4. Das System einstellen

### 4.1 Beispielsysteme

Wählen Sie in **Art › Modell**. Die Parameter beginnen bei den Werten der Tabelle und lassen sich darunter ändern. Darunter sagt **Zustände**, was jeder Zustand x₁, x₂, … physikalisch ist, mit seiner Einheit.

| Modell | Zustände | Eingänge | Ausgänge | Parameter |
|---|---|---|---|---|
| Gleichstrommotor | ω, i | v | ω | J, b, K, R, L |
| Feder-Masse-Dämpfer | x, v | f | x | m, c, k |
| Inverses Pendel auf einem Wagen | x, θ, ẋ, θ̇ | f | x, θ | M, m, l, g |
| Vier-Tank-System | h1 … h4 | v1, v2 | h1, h2 | S, a, k, γ1, γ2, v0, g |

Das inverse Pendel auf dem Wagen ist um die aufrechte Lage linearisiert, das Vier-Tank-System um seinen Arbeitspunkt. Für diese beiden zeichnet **Mit dem Modell vor der Linearisierung vergleichen** die Antwort der Bewegungsgleichungen vor der Linearisierung (Runge–Kutta) gepunktet. Mit einer Zustandsrückführung oder einer Folgeregelung wirkt derselbe Regler auch auf dieses Modell. Die Zustände und Ausgänge des Vier-Tank-Systems sind Abweichungen vom Arbeitspunkt, und seine **Endzeit** beginnt bei 300 s.

**Als Matrizen bearbeiten** wechselt zum System **Matrizen (A, B, C, D eingeben)** und übernimmt die Matrizen des Beispiels, um sie zu bearbeiten.

### 4.2 Matrizen schreiben

Mit **Matrizen (A, B, C, D eingeben)** schreibt man A, B, C, D:

- Leerzeichen oder Kommas zwischen den Elementen einer Zeile, Semikolons zwischen den Zeilen: `[0 1; -2 -3]` (die äußeren `[ ]` dürfen fehlen);
- ein Element darf ein Ausdruck sein (`2*pi`, `sqrt(2)`, `1e-3`), aber nicht das Symbol eines Parameters;
- ein leeres D ist die Nullmatrix. Bis zu 20 Zustände.

### 4.3 Eine Übertragungsfunktion eingeben

Mit **Übertragungsfunktion N(s)/D(s)** schreibt man die Koeffizienten von Zähler und Nenner in fallenden Potenzen von s, zum Beispiel `[1 3 2]`. **Realisierung** wählt die **Regelungsnormalform** oder die **Beobachtungsnormalform** für A, B, C, D.

### 4.4 Anfangszustand, Führungsgröße (Eingang) und Endzeit

- **Anfangszustand › x(0)**: zum Beispiel `[1; 0]` (Zeile oder Spalte). Leer: null.
- **Führungsgröße (Eingang) › Art**: **Keine (Antwort ohne Eingang)**, **Sprung**, **Impuls**, **Sinus**, **Rampe**. Bei mehreren Eingängen wählt **Wirkt auf** einen. In einer Folgeregelung ist der Eingang die Führungsgröße r.
- **Endzeit (s)** im Feld **Zeitantwort**: wie lange die Antwort berechnet wird.

Die Antwort zu den Abtastzeitpunkten ist exakt: Sie wird mit der Matrixexponentialfunktion des um das eingangserzeugende System erweiterten Systems berechnet.

## 5. Die Felder lesen

### 5.1 Zeitantwort und Bewegung

Die **Zeitantwort** zeichnet die gewählten Größen (**Zustände**, **Ausgänge**, **Eingänge**) über der Zeit. Die Antwort des Modells vor der Linearisierung und die Schätzung des Beobachters werden überlagert; die Legende sagt die Art jeder Linie. Die **Animation** zeichnet das Beispielsystem im Zustand zum Zeitpunkt des Schiebereglers.

### 5.2 Phasenebene

Die Trajektorie mit zwei Zuständen als Achsen. Bei einem System mit zwei Zuständen zeigen Pfeile die Richtung von dx/dt und Geraden die der Eigenvektoren: Startet man auf einem Eigenvektor eines reellen Eigenwerts, nähert sich der Zustand dem Ursprung (oder entfernt sich) entlang dieser Richtung.

### 5.3 Eigenwerte und Stabilität

**Pole und Nullstellen** zeichnet die Eigenwerte als × in der komplexen Ebene und gibt ihre Real- und Imaginärteile in einer Tabelle. Das System ist asymptotisch stabil, wenn alle Realteile negativ sind. Mit einer Regelung sind die Pole des geschlossenen Kreises die roten ×, und die Eigenwerte von A bleiben in einer anderen Farbe; mit einem Beobachter sind seine Pole blaue ×, und die Tabelle gibt die Pole des ganzen Kreises. In derselben Ebene werden die Nullstellen der im Feld **Übertragungsfunktion** gewählten Übertragungsfunktion als ○ gezeichnet, und eine zweite Tabelle gibt ihre Real- und Imaginärteile.

### 5.4 Übertragungsfunktion

Die **Übertragungsfunktion** gibt nur die Übertragungsfunktion vom gewählten Eingang zum Ausgang (bei mehreren Ein- und Ausgängen auch die Übertragungsmatrix). Ihre Nullstellen (○) werden mit den Eigenwerten im Feld **Pole und Nullstellen** gezeichnet und dort aufgeführt; fallen ein Pol und eine Nullstelle zusammen, sagt dieses Feld, dass ein Teil des Systems von diesem Eingang nicht angeregt oder an diesem Ausgang nicht gesehen wird (Kapitel 6 des Lehrbuchs). Die Messwerte der Sprungantwort stehen in den Feldern **Entwurfsvorgaben** und **Dominante Pole (Näherung 2. Ordnung)**.

### 5.5 Steuerbarkeit und Beobachtbarkeit

Die Steuerbarkeits- und die Beobachtbarkeitsmatrix, ihre Ränge und die Folgerung, und der Test für jeden Eigenwert (PBH-Test). Für einen Eingang und einen Ausgang auch die steuerbare und die beobachtbare Normalform; **Diese Matrizen verwenden** wechselt in diese Form.

Ein nicht steuerbarer Eigenwert bleibt, wo er ist, was auch immer K ist, und ein nicht beobachtbarer, was auch immer die Beobachterverstärkung L ist; das Diagramm von **Pole und Nullstellen** umgibt die ersten mit einem gestrichelten Quadrat und die zweiten mit einer gestrichelten Raute. Polvorgabe (und Beobachter) behalten sie: Schreiben Sie sie unter die Pole, und die des steuerbaren (beobachtbaren) Teils werden mit den übrigen vorgegeben; sonst nennt der Text der Pole sie. Ein umrahmter Pol lässt sich nicht ziehen; ein Druck darauf sagt den Grund.

### 5.6 Moden

Das Feld **Analyse und Entwurf › Moden (Eigenbewegungen)** schreibt die freie Bewegung ẋ = F x ab x(0) (F = A ohne Regelung, A − BK mit Zustandsrückführung, der Kreis mit dem Integrator und z(0) = 0 bei einer Folgeregelung mit Integrator; Führungsgröße null) als Summe von Moden x(t) = Σ cᵢ e^{λᵢt} vᵢ. Die Tabelle gibt für jede Mode den Eigenwert λᵢ (mit der Zeitkonstanten τ, wenn reell, ζ und ωn bei einem komplexen Paar), den Eigenvektor vᵢ (Länge eins, sein größtes Element positiv reell) und den Koeffizienten c = V⁻¹ x(0) (V: die Eigenvektoren nebeneinander). Ein komplexes Paar ist eine einzige Mode 2 Re(c e^{λt} v), die schwingt.

Das Diagramm zeichnet für den in **Zeigen** gewählten Zustand oder Ausgang die Bewegung in jeder Mode (gestrichelt) und ihre Summe (durchgezogen, e^{Ft} x(0)). **x(0) = v** in einer Zeile setzt diesen Eigenvektor (beim Paar seinen Realteil) in x(0), sodass die freie Bewegung nur diese Mode enthält (mit Integrator nicht angeboten). Hat ein mehrfacher Eigenwert weniger unabhängige Eigenvektoren als seine Vielfachheit (ein Jordan-Block, etwa zwei gleiche Pole für ein System mit einem Eingang), enthält die Bewegung Terme t e^{λt} und ist keine Summe von Moden: Nur die Eigenwerte werden gegeben. Mit einem Beobachter zeigt das Feld die Moden der Zustandsrückführung (der Fehler x − x̂ hat die von A − LC); bei digitaler Regelung die des zeitkontinuierlichen Entwurfs.

### 5.7 Frequenzgang (Bode-Diagramm)

Das Feld **Diagramme › Frequenzgang (Bode-Diagramm)** zeichnet Betrag (dB) und Phase (°) von G(jω) = C(jωI − A)⁻¹B + D in zwei Diagrammen übereinander, über der Kreisfrequenz ω auf logarithmischer Achse, von zwei Dekaden unter den Eigenwerten bis zwei Dekaden darüber. **Von** wählt:

- **Regelstrecke P(s)**: vom Eingang zum Ausgang, die in **Vom Eingang** und **Zum Ausgang** gewählt sind (dieselbe Wahl wie im Feld der Übertragungsfunktion).
- **Geschlossener Kreis** (mit Regelung): vom Eingang v der Zustandsrückführung oder von der Führungsgröße r einer Folgeregelung zum Ausgang. Eine Folgeregelung hat bei tiefen Frequenzen 0 dB (keine bleibende Regelabweichung).
- **Kreis L(s) (am Eingang aufgetrennt)** (Regelstrecke mit einem Eingang und mit Regelung): der am Eingang der Regelstrecke aufgeschnittene Kreis, L(s) = K(sI − A)⁻¹B; mit Integrator [K Kz] des erweiterten Systems; mit Beobachter −C(s)P(s) mit dem Regler C(s) vom Ausgang zum Eingang. Die Nullstellen von 1 + L(s) sind die Pole des geschlossenen Kreises. Es gibt die **Amplitudenreserve** (−|L| in dB, wo die Phase −180° ist) und die **Phasenreserve** (180° + ∠L, wo |L| = 0 dB) mit ihrem ω und zeichnet 0 dB, −180° und die Schnittpunkte gestrichelt. ∞, wenn es keinen Schnitt gibt (der Kreis eines LQR hat mindestens 60° Phasenreserve und unendliche Amplitudenreserve).

Bei digitaler Regelung wird nur die Regelstrecke gezeichnet. Der Tooltip des Diagramms gibt ω in rad/s.

### 5.8 Rechenschritte (von Hand)

Das Feld **Analyse und Entwurf › Rechenschritte (von Hand)** zeigt Schritt für Schritt, wie die Ergebnisse der anderen Felder von Hand gefunden werden, mit den Zahlen des eingestellten Systems (bei einem Modellfehler die des Entwurfsmodells). Wählen Sie die Rechnung in **Rechnung**:

- **Charakteristisches Polynom und Eigenwerte**: die Matrix sI − A, ihre Determinante det(sI − A) (bei zwei Zuständen über tr A und det A), ihre Wurzeln und was sie über die Stabilität sagen.
- **Übertragungsfunktion C(sI − A)⁻¹B + D**: der Nenner det(sI − A), die adjungierte Matrix adj(sI − A) (eine Matrix von Polynomen), der Zähler C adj(sI − A) B und G(s) mit D addiert; bei mehreren Ein- oder Ausgängen vom Eingang zum Ausgang, die im Feld der Übertragungsfunktion gewählt sind. Gemeinsame Wurzeln von Zähler und Nenner werden genannt: Sie kürzen sich, und diese Eigenwerte sind von diesem Eingang nicht steuerbar oder an diesem Ausgang nicht beobachtbar.
- **Steuerbarkeitsmatrix und ihr Rang**, **Beobachtbarkeitsmatrix und ihr Rang**: jeder Block (AB, A²B, …; CA, CA², …) als Produkt, die zusammengesetzte Matrix, ihre Determinante, wenn sie quadratisch ist, der Rang und die Folgerung.
- **Polvorgabe (Ackermann-Formel)** (Zustandsrückführung oder Folgeregelung mit Vorfilter, mit einem Eingang, K aus den Polen): α(s) aus den Polen, U<sub>c</sub> und ihre Inverse, α(A), K = [0 ⋯ 0 1] U<sub>c</sub><sup>−1</sup> α(A) und die Probe det(sI − A + BK) = α(s).
- **Beobachterverstärkung (Ackermann-Formel)** (vollständiger Beobachter mit einem Ausgang): ebenso mit U<sub>o</sub>, L = α(A) U<sub>o</sub><sup>−1</sup> [0 ⋯ 0 1]<sup>T</sup> und det(sI − A + LC).

Die Zahlen sind dieselben, die die anderen Felder zeigen, sodass die Schritte eine Rechnung von Hand prüfen. Breite Formeln rollen seitlich.

### 5.9 Koordinatenwechsel x = Tz

Das Feld **Analyse und Entwurf › Koordinatentransformation x = Tz** schreibt das System in einem neuen Zustand z mit x = Tz: ż = T⁻¹AT z + T⁻¹B u, y = CT z + Du. Wählen Sie T in **Koordinaten**:

- **Modalform (Eigenvektoren)**: die Eigenvektoren als Spalten von T, sodass T⁻¹AT diagonal ist; ein komplexes Paar σ ± jω gibt seinen Real- und Imaginärteil und einen Block [σ ω; −ω σ]. Ein mehrfacher Eigenwert mit zu wenigen Eigenvektoren hat keine Modalform.
- **Regelungsnormalform**, **Beobachtungsnormalform** (ein Eingang und ein Ausgang, steuerbar bzw. beobachtbar): das T, das diese Form gibt.
- **Eine eingegebene Matrix T**: jede invertierbare n × n-Matrix, geschrieben in **T =**.

Das Feld gibt T und die Matrizen in z und stellt nebeneinander, was sich nicht ändert: die Eigenwerte, die Übertragungsfunktion (die im Feld der Übertragungsfunktion gewählte) und die Ränge der Steuerbarkeits- und Beobachtbarkeitsmatrix, jedes mit einem ✓. Das Diagramm zeigt die Zustände z(t) = T⁻¹x(t) der Zeitantwort: Sie unterscheiden sich von x(t), aber der Ausgang y(t) ist derselbe. **Diese Matrizen verwenden** stellt das System auf die Matrizen in z um.

### 5.10 Ljapunow-Funktion V(x) = xᵀPx

Das Feld **Analyse und Entwurf › Ljapunow-Funktion V(x) = xᵀPx** löst die Ljapunow-Gleichung FᵀP + PF = −Q für die Matrix F der freien Bewegung (A ohne Regelung; der geschlossene Kreis mit Zustandsrückführung oder Folgeregelung, das F des Feldes der Moden) und ein in **Q =** geschriebenes positiv definites Q (leer: die Einheitsmatrix; eine Zeile ihrer Diagonalelemente genügt). Es gibt P, seine Eigenwerte und die Folgerung: P ist genau dann positiv definit, wenn das System asymptotisch stabil ist, und dann nimmt V(x) = xᵀPx entlang jeder Bewegung ab (dV/dt = −xᵀQx). Es zeichnet V(x(t)) entlang der freien Bewegung ab x(0) und, bei zwei Zuständen, Höhenlinien V = c gestrichelt mit der Bewegung, die sie nach innen kreuzt.

## 6. Die Regelung entwerfen

### 6.1 Zustandsrückführung und Polvorgabe

Wählen Sie **Zustandsrückführung u = −Kx + v** in **Regelung › Art**. Die **Verstärkung K** findet man auf drei Arten:

- **Polvorgabe**: Schreiben Sie die Pole des geschlossenen Kreises in **Pole**, zum Beispiel `-2, -3, -1±2j` (± gibt ein konjugiertes Paar). Bei einem Eingang wird K mit der Formel von Ackermann gefunden. Die Pole lassen sich auch ziehen: die roten × im Eigenwertdiagramm.
- **K eingeben**: Schreiben Sie K als Matrix.
- **LQR (Gewichte Q, R)**: Abschnitt 6.2.

Der in **Führungsgröße (Eingang)** eingestellte Eingang wird v und zu −Kx addiert. Das Feld **Zustandsrückführung** gibt K, das charakteristische Polynom det(sI − A + BK) des geschlossenen Kreises und das größte \|u\|.

Bei mehreren Eingängen wählt **Mehrere Eingänge** **Die kleinste gefundene Verstärkung** (unter auf mehrere Arten gefundenen Verstärkungen die mit der kleinsten Frobenius-Norm) oder **Eingänge mit Gewichten g zusammenfassen** (u = g w fasst die Eingänge zu einem zusammen, und K = g k: das Verfahren des Lehrbuchs).

<!-- shot: feedback -->
![Zustandsrückführung des inversen Pendels](img/feedback.de.png)

### 6.2 Optimale Regelung (LQR)

Wählen Sie **LQR (Gewichte Q, R)** in **Verstärkung K** und schreiben Sie die Gewichte der Kosten J = ∫(xᵀQx + uᵀRu)dt: Q der Zustände und R der Eingänge, als Matrizen oder Zeilen ihrer Diagonalelemente (`[1 10 1 1]`). Das Feld gibt die Lösung P der Riccati-Gleichung, die minimalen Kosten J = x(0)ᵀP x(0) ab x(0) und, bei einem Eingang, die kleinste Rückführdifferenz |1 + K(jωI − A)⁻¹B| (mindestens 1: die Kreisbedingung). In einer Folgeregelung mit Integrator hat Q n + 1 Zeilen, die letzte für das Integral des Fehlers.

### 6.3 Folgeregelungen

Wählen Sie **Folgeregelung: Vorfilter** oder **Folgeregelung: Integrator** in **Regelung › Art**. Der in **Führungsgröße (Eingang)** eingestellte Eingang wird die Führungsgröße r, der der in **Geführter Ausgang** gewählte Ausgang folgt.

- Vorfilter: u = −Kx + N r, wobei N die stationäre Verstärkung auf 1 bringt. Ein Modellfehler oder eine Störung hinterlässt eine bleibende Regelabweichung.
- Integrator: u = −Kx + kI∫(r − y)dt, mit K und kI aus den n + 1 Polen des erweiterten Systems (oder aus LQR). Eine sprungförmige Störung oder ein Modellfehler hinterlässt keine bleibende Regelabweichung.

Das Feld gibt den Endwert, den Fehler am Ende, das Überschwingen (bezogen auf den Endwert), die Anstiegszeit, die Einschwingzeit und das größte \|u\|, gemessen bevor die Störung beginnt. In **Systemaufbau › Entwurfsvorgaben** geschriebene Grenzen erhalten ✓, wenn sie erfüllt sind, sonst ✗ (6.8).

Bei mehreren Ausgängen lässt **Alle Ausgänge** in **Geführter Ausgang** jeden Ausgang seiner eigenen Führungsgröße folgen (Vorfilter mit der Inversen der stationären Verstärkung oder ein Integrator pro Ausgang).

### 6.4 Störung und Modellfehler

- **Störung**: d wird zum Eingang der Regelstrecke addiert (die Regelstrecke erhält u + d): ihre **Art** (Sprung, Sinus), **Amplitude**, Anfangszeitpunkt (**Ab dem Zeitpunkt**) und bei einem Sinus **Kreisfrequenz**.
- **Simulierte Strecke › Die Strecke unterscheidet sich vom Entwurfsmodell**: Die simulierte Regelstrecke erhält eigene Parameter, während der Entwurf das Modell behält, um die Robustheit des Entwurfs zu prüfen.
- **Stellgrößenbegrenzung**: Mit **Jeden Eingang auf |u| ≤ u_max begrenzen** wird der vom Regler berechnete Eingang an jedem Eingang auf ±**Größter Eingang u_max** begrenzt, bevor er die Regelstrecke erreicht. Beobachter und Antwort verwenden den begrenzten Eingang. Es gibt kein Anti-Windup: Ein Integrator integriert weiter, während der Eingang begrenzt ist (man sieht sein Windup).

### 6.5 Beobachter

Wählen Sie **Vollständiger Beobachter** (n Pole) oder **Reduzierter Beobachter** (n − p Pole, p die Anzahl der Ausgänge) in **Beobachter › Art** und schreiben Sie seine **Pole**. Der Beobachter schätzt den Zustand aus dem Ausgang y und dem Eingang u; mit einer Regelung verwendet der Regler die Schätzung x̂ statt x. **x̂(0)** ist die Anfangsschätzung (leer: null). **Messrauschen › Standardabweichung des Messrauschens** addiert normalverteiltes Rauschen zum gemessenen Ausgang (gleiche Einstellungen, gleiches Rauschen).

Die Zeitantwort zeichnet auch die Schätzung. Die Tabelle der Pole gibt die des ganzen Kreises: die Pole der Regelung und die des Beobachters zusammen (das Separationsprinzip). Das Feld **Beobachter** gibt die Verstärkung L, die Pole, den Schätzfehler am Ende und die Übertragungsfunktion des Reglers, der die Schätzung verwendet. Die Pole des Beobachters lassen sich ziehen: die blauen ×.

Darunter zeichnet das Feld den Schätzfehler e = x − x̂ jedes Zustands über der Zeit. Bei einem vollständigen Beobachter folgt er ė = (A − LC)e: Er geht mit den Polen des Beobachters gegen null, was auch immer Regelung und Eingang sind (mit Rauschen oder Modellfehler geht er nicht gegen null). Mit einer Regelung prüft die Zeile **Separation**, dass die Pole des ganzen Kreises die der Regelung und die des Beobachters sind, sodass beide getrennt entworfen werden.

<!-- shot: observer -->
![Schätzung des Beobachters](img/observer.de.png)

### 6.6 Digitale Regelung

Kreuzen Sie **Digitale Regelung › Mit einem Halteglied nullter Ordnung abtasten** an: Der Regler misst zu den Abtastzeitpunkten t = kT, berechnet den Eingang und hält ihn bis zur nächsten Abtastung, während sich die Regelstrecke zeitkontinuierlich bewegt.

- **Abtastzeit T**.
- **Entwurf**: **Zeitkontinuierlich entworfen, dann abgetastet** (die Pole oder das K des zeitkontinuierlichen Entwurfs unverändert) oder **Für das zeitdiskrete Modell (Pole als z)** (Pole als z geschrieben, 0 für Deadbeat-Regelung; LQR mit den Kosten Σ(xᵀQx + uᵀRu); vollständiger Prädiktionsbeobachter). Ein Wechsel des Entwurfs schreibt die Pole zwischen s und z mit z = e^{sT} um.
- **Verzögerung um einen Abtastschritt**: Der berechnete Eingang wird bei der nächsten Abtastung aufgeschaltet.
- **Auflösung der A/D-Wandlung**: Der gemessene Ausgang wird auf ihre Stufen gerundet.

Das Feld **Digitale Regelung** gibt A_d, B_d, die z-Ebene mit dem Einheitskreis (die Eigenwerte von A_d und die Pole des abgetasteten Kreises) und die z-Übertragungsfunktion. Der Kreis ist stabil, wenn alle Pole innerhalb des Einheitskreises liegen. Bei einem zeitkontinuierlichen Entwurf zeichnet die Zeitantwort auch die Antwort der zeitkontinuierlichen Regelung. **Aktualisierungsgleichungen des Reglers** schreibt den Regler als C- oder Python-Programm (**Kopieren**).

<!-- shot: digital -->
![Feld der digitalen Regelung](img/digital.de.png)

### 6.7 Mehrere Eingänge und mehrere Ausgänge

Für ein System mit mehreren Ein- oder Ausgängen (das Vier-Tank-System oder Matrizen) gibt das Feld **Übertragungsfunktion** die Übertragungsmatrix G(s), und das Feld **Pole und Nullstellen** ihre stationäre Verstärkung G(0) und die Matrix der relativen Verstärkungen Λ: Eine Diagonale nahe 1 bedeutet wenig Kopplung, Elemente außerhalb der Diagonale fern von 0 und 1 eine starke Kopplung. Polvorgabe wie in 6.1, Folgeregelungen wie in 6.3.

<!-- shot: mimo -->
![Übertragungsmatrix des Vier-Tank-Systems](img/mimo.de.png)

### 6.8 Entwurfsspezifikationen

Schreiben Sie die Spezifikationen in **Systemaufbau › Entwurfsvorgaben** und sehen Sie ihre Prüfung im Feld **Analyse und Entwurf › Entwurfsvorgaben** (eine leer gelassene Spezifikation wird nicht geprüft).

| Spezifikation | Was gemessen wird |
| --- | --- |
| Überschwingen ≤ (%), Anstiegszeit ≤ (s), Einschwingzeit ≤ (s) | In einer Folgeregelung die Antwort des folgenden Ausgangs (bevor die Störung beginnt); sonst die Sprungantwort vom Eingang zum im Feld **Übertragungsfunktion** gewählten Ausgang (mit Regelung die des geschlossenen Kreises) |
| Fehler \|r − y\| am Ende ≤ | Der Fehler der Folgeregelung zur Endzeit |
| Größtes \|u\| ≤ | Alle Eingänge in der gezeigten Antwort |
| Dämpfung ζ ≥ | Die kleinste Dämpfung der Pole des geschlossenen Kreises (mit Beobachter die des ganzen Kreises; bei digitaler Regelung mit s = ln z / T zurückgerechnet) |
| Realteil ≤ −σ | Der größte Realteil derselben Pole |

Das Feld gibt jeden Wert mit ✓ oder ✗, und ob alle erfüllt sind. Das Eigenwertdiagramm von **Pole und Nullstellen** zeichnet die Grenze des von ζ und σ zugelassenen Gebiets (zwei Halbgeraden vom Ursprung und eine Senkrechte) grün gestrichelt, und die Zeitantwort einer Folgeregelung zeichnet auch das größte zulässige Überschwingen und die Einschwingzeit gestrichelt, wenn sie Ausgänge zeichnet.

### 6.9 Dominante Pole (Näherung zweiter Ordnung)

Das Feld **Analyse und Entwurf › Dominante Pole (Näherung 2. Ordnung)** zeigt die Pole des geschlossenen Kreises (ohne Regelung die Eigenwerte von A), die der imaginären Achse am nächsten liegen, als dominante Pole (ein komplexes Paar mit ζ und ωn oder ein reeller Pol mit seiner Zeitkonstanten τ), und stellt Überschwingen, Spitzenzeit, Einschwingzeit (2 %) und Anstiegszeit (10–90 %), die die Formeln des Systems zweiter Ordnung ωn²/(s² + 2ζωn s + ωn²) (oder erster Ordnung) vorhersagen, neben die der Antwort (die zur Messung der Spezifikationen, 6.8). Es sagt, dass die Näherung gilt, wenn die übrigen Pole mindestens 5-mal so weit entfernt sind wie der Realteil der dominanten Pole, grob ist bei 2- bis 5-mal, und darunter nicht gilt; Nullstellen werden nicht berücksichtigt. Das Diagramm zeichnet Antwort und Näherung, beide mit Endwert 1.

Darunter gibt **Pole aus ζ und ωn** das dominante Paar −ζωn ± jωn√(1 − ζ²) und die übrigen von der Regelung benötigten Pole (reell, bei −5σ, −6σ, …). **Aus den Entwurfsvorgaben** nimmt ζ aus dem Überschwingen und ωn aus der Einschwingzeit, die dort geschrieben sind. **Diese Pole vorgeben** schreibt sie als Pole der Zustandsrückführung (wechselt zur Zustandsrückführung, wenn es noch keine Regelung gibt, als z = e^{sT} bei einem Entwurf am zeitdiskreten Modell).

### 6.10 Polortskurve bei Änderung eines Parameters

Das Feld **Diagramme › Polortskurve bei Änderung eines Parameters** zeichnet als Punkte die Pole des geschlossenen Kreises (ohne Regelung die Eigenwerte von A), wenn sich ein Parameter von 1/100 bis 100 mal seinem aktuellen Wert ändert (das Gegenstück zur parametrischen Wurzelortskurve von SigmaOmega). Die Punkte sind blass für kleine Werte und dunkel für große; die aktuellen Pole sind rote ×. **Parameter** bietet drei Arten:

- **Verstärkung K × k**: das entworfene K (und die Integratorverstärkung einer Folgeregelung mit Integrator) mal k, der Entwurf bleibt
- **Gewicht R × ρ (LQR)**: das R des LQR mal ρ, für jedes ρ neu entworfen (ein kleineres R schont den Eingang weniger und schiebt die Pole nach links)
- die Parameter des Beispielmodells: Der Regler bleibt, und ein Parameter der Regelstrecke ändert sich (die Robustheit des Entwurfs)

Zeigen Sie auf die Kurve, um unter dem Diagramm den Wert (den Faktor) und seine Pole zu lesen; klicken Sie, um den Wert in die Einstellungen zu setzen (K × k als K mit **K eingeben**, R × ρ als R, einen Parameter des Modells als seinen Wert). Bei digitaler Regelung zeichnet es die Pole in der s-Ebene des zeitkontinuierlichen Entwurfs.

### 6.11 Parametervariation

Das Feld **Analyse und Entwurf › Parametervariation** gibt einem Parameter bis zu 8 Werte und führt die Einstellungen für jeden aus, um sie zu vergleichen (das Gegenstück zur Parametervariation von SigmaOmega). **Parameter** bietet dieselben Arten wie die Polortskurve (6.10): Schreiben Sie in **Werte**, durch Kommas getrennt, die Faktoren von **Verstärkung K × k** und **Gewicht R × ρ (LQR)** (des aktuellen Werts) oder die Werte eines Parameters des Beispielmodells (zu Beginn 0,5, 1, 2 und 4 mal sein aktueller Wert).

Das Diagramm zeichnet die Zeitantwort des in **Zeigen** gewählten Ausgangs oder Eingangs für jeden Wert in seiner Farbe, und die Tabelle gibt für jeden Wert die Pole, die Stabilität, Überschwingen und Einschwingzeit (der Antwort zur Messung der Spezifikationen, 6.8), das größte |u| und ob alle Spezifikationen erfüllt sind (✓/✗; — ohne Spezifikationen). Die Zeile des aktuellen Werts trägt (aktuell). Ein Klick auf eine Zeile setzt ihren Wert in die Einstellungen (wie ein Klick auf die Polortskurve). Parameter und Werte gehören zum Feld: Sie werden nicht in den Einstellungen oder im Link gehalten.

## 7. Eingaben schreiben: Übersicht

| Feld | Schreibweise | Beispiel |
|---|---|---|
| Matrizen A, B, C, D, K | Leerzeichen oder Kommas in einer Zeile, Semikolons zwischen den Zeilen | `[0 1; -2 -3]` |
| Vektoren x(0), x̂(0) | Zeile oder Spalte | `[1; 0]`, `[1 0]` |
| Pole | Durch Kommas getrennt; ± für ein konjugiertes Paar; z beim zeitdiskreten Entwurf | `-2, -3, -1±2j`, `0.5, 0` |
| Gewichte Q, R | Matrix oder Zeile der Diagonalelemente | `[1 10 1 1]`, `[0.1]` |
| Gewicht g | Ein Element pro Eingang | `[1 2]` |
| Zahlen | Dürfen Ausdrücke sein | `2*pi`, `sqrt(2)`, `1e-3` |

## 8. Entwurfsaufgaben und Selbstkontrollübungen

### 8.1 Die Aufgaben

Wählen Sie eine Art von **Entwurfsaufgabe** in **Übungen** in der Werkzeugleiste: Regelstrecke und Bedingungen der Aufgabe werden sofort eingestellt, und das Feld **Entwurfsaufgabe** erscheint. Seine **Nummer** ändert die Nummer, und eine neue Nummer stellt die Aufgabe dieser Nummer ein. Jede Nummer würfelt die Parameter der Regelstrecke und die Bedingungen aus (Führungsgröße, Störung, Anfangszustand, Rauschen, Abtastperiode), und dieselbe Nummer gibt immer dieselbe Aufgabe: Geben Sie jedem Studierenden eine Nummer, und jeder erhält eine eigene Aufgabe.

| Aufgabe | Ziel | Anforderungen | Lehrbuch |
|---|---|---|---|
| Folgeregelung mit Integrator für einen Gleichstrommotor | Die Winkelgeschwindigkeit folgt einer sprungförmigen Führungsgröße und unterdrückt eine sprungförmige Störung | Folgeregelung mit Integrator | Kap. 8 |
| Zustandsrückführung mit einem Beobachter | Einen Feder-Masse-Dämpfer, von dem nur die Lage mit Rauschen gemessen wird, auf 0 zurückbringen | Zustandsrückführung und Beobachter | Kap. 9, 10 |
| Inverses Pendel auf einem Wagen (Folgeregelung mit Integrator) | Den Wagen an eine Position bringen und das Pendel aufrecht halten; auch das Modell vor der Linearisierung muss die Spezifikationen erfüllen | Folgeregelung mit Integrator, die x folgt | Kap. 8, 11 |
| Digitale Regelung eines Gleichstrommotors | Die erste Aufgabe mit einem digitalen Regler mit einer Abtastung Verzögerung | Folgeregelung mit Integrator, digitale Regelung | Kap. 13 |

### 8.2 Eine Aufgabe bearbeiten

1. Wählen Sie eine Aufgabe in **Übungen** und ändern Sie bei Bedarf die **Nummer** im Feld **Entwurfsaufgabe**: Regelstrecke und Bedingungen werden eingestellt, und die Regelung wird gelöscht.
2. Das Feld **Entwurfsaufgabe n: …** gibt die Aufgabe, die Parameter der Regelstrecke und eine Tabelle der Anforderungen und Spezifikationen.
3. Entwerfen Sie mit den Funktionen von Kapitel 6 einen Regler in den Einstellungen. Jede Änderung wird neu bewertet: ✓ für Erfülltes, ✗ sonst. Ist alles erfüllt, sagt das Feld „Alle Anforderungen und Vorgaben sind erfüllt.“.

Alle Spezifikationen sind obere Schranken:

| Spezifikation | Wie sie gemessen wird |
|---|---|
| Überschwingen (%) | Das Überschwingen des folgenden Ausgangs, bezogen auf seinen Endwert (bevor die Störung beginnt) |
| Ausregelzeit (2 %) (s) | Der Zeitpunkt, nach dem er innerhalb ±2 % des Endwerts bleibt (bevor die Störung beginnt) |
| Größtes |u| | Der größte Betrag des Eingangs über die ganze Antwort |
| Fehler |r − y| am Ende | Der Unterschied zwischen Führungsgröße und Ausgang zur Endzeit |
| Größtes |θ| (rad) | Der größte Betrag des Pendelwinkels |
| Zeit, bis |x| innerhalb von 5 % von x(0) bleibt (s) | Der Zeitpunkt, nach dem \|x\| ≤ 0,05 \|x(0)\| gilt |

Werden die Parameter der Regelstrecke oder die Bedingungen der Aufgabe (Eingang, Störung, Anfangszustand, Rauschen, Endzeit, Abtastung) geändert, sagt das Feld es, und die Aufgabe gilt nicht als erfüllt. **Aufgabe starten** stellt sie wieder ein (und löscht die Regelung). Um die Aufgabe zu verlassen, wählen Sie **Keine (keine Übung)** in **Übungen**.

### 8.3 Referenzentwurf

**Referenzentwurf** im Feld **Entwurfsaufgabe** ersetzt Ihren Entwurf durch einen, der die Aufgabe erfüllt (Polvorgabe oder LQR, mit Beobachter oder Abtastung, wenn die Aufgabe es verlangt). Die Spezifikationen sind die Leistung dieses Referenzentwurfs plus einer kleinen Reserve, sodass jede Aufgabe erfüllbar ist. Er ist nur eine mögliche Antwort: Ändern Sie Pole oder Gewichte, um einen Entwurf zu finden, der die Spezifikationen mit mehr Reserve oder mit kleinerem \|u\| erfüllt.

<!-- shot: task -->
![Feld einer Entwurfsaufgabe](img/task.de.png)

### 8.4 In der Lehrveranstaltung

- Geben Sie eine Art von Aufgabe und eine Nummer. Die Studierenden geben ihren Entwurf mit **Link kopieren** oder **In Datei speichern** des Menüs **Datei** ab: Link oder Datei enthalten die Aufgabe (Art und Nummer) und den ganzen Entwurf, und beim Öffnen erscheint dieselbe Bewertung.
- Die Bewertung geschieht im Browser; keine Note wird irgendwo gespeichert oder gesendet.

### 8.5 Selbstkontrollübungen

Wählen Sie eine Art unter **Selbsttest-Übung** in **Übungen**: Das Feld **Selbsttest-Übung** erscheint. Anders als bei einer Entwurfsaufgabe ändern sich die Einstellungen nicht (eine Übung und eine Entwurfsaufgabe lassen sich nicht zusammen wählen: Die Wahl der einen entfernt die andere).

| Art | Aufgabe | Antworten |
| --- | --- | --- |
| Linearisierung um eine Ruhelage | ẍ + cẋ + a sin x = bu und eine Ruhelage (x = 0 oder π) | a₂₁, a₂₂ von A und b₂ von B des linearisierten Systems |
| Die Matrixexponentialfunktion und die Antwort ohne Eingang | 2 × 2-Matrix A, x(0), ein Zeitpunkt t | x₁(t), x₂(t) von x(t) = e^(At)x(0) |
| Eigenwerte und Stabilität | 2 × 2-Matrix A | Eigenwerte (durch Kommas getrennt, in beliebiger Reihenfolge), asymptotisch stabil oder nicht (1/0) |
| Übertragungsfunktion einer Zustandsgleichung | A, B, C | b₁, b₀, a₁, a₀ von G(s) = (b₁s + b₀)/(s² + a₁s + a₀) |
| Kennwerte eines Systems zweiter Ordnung | ζ, ωₙ | Überschwingen M_p (%), Spitzenzeit t_p, Einschwingzeit t_s ≈ 4/(ζωₙ) |
| Steuerbarkeit und Beobachtbarkeit | A, B, C | Ränge von [B AB] und [C; CA] |
| Polvorgabe durch Zustandsrückführung | A, B = (0 1)ᵀ, gewünschte Pole | K = (k₁ k₂) |
| Verstärkungen einer Folgeregelung mit Integrator | ẋ = ax + bu, y = x, gewünschte Pole | k, k_I von u = −kx + k_I z |
| Verstärkung eines Beobachters | A, C = (1 0), gewünschte Pole | L = (l₁, l₂)ᵀ |
| Pole des Kreises mit einem Beobachter | A, B, C, K, L | Die Pole des ganzen Kreises (vier) |
| LQR eines Systems erster Ordnung | ẋ = ax + bu, q, r | Lösung P der Riccati-Gleichung, Verstärkung K, Pol des geschlossenen Kreises |
| Diskretisierung mit einem Halteglied nullter Ordnung | ẋ = ax + bu, T | a_d, b_d |
| Stabilität eines zeitdiskreten Systems | 2 × 2-Matrix A, T | Eigenwerte von A_d = e^(AT), asymptotisch stabil oder nicht (1/0) |
| Deadbeat-Regelung | ẋ₁ = x₂, ẋ₂ = bu, T | K = (k₁ k₂), das beide Pole nach 0 legt |
| Relative-Gain-Array | Matrix der stationären Verstärkungen G(0) | λ₁₁, λ₁₂, die Paarung mit weniger Kopplung (1/2) |

1. Die Nummer gibt die Aufgabe, und dieselbe Nummer gibt immer dieselbe Aufgabe (kleine ganze Zahlen, damit sie sich von Hand lösen lässt). Ändern Sie sie in **Nummer** oder drücken Sie **Neue Aufgabe** für eine zufällige Nummer.
2. Geben Sie die Antworten ein und drücken Sie **Prüfen**: Jede Antwort erhält ✓ oder ✗, und die Anzahl der richtigen wird gezeigt (eine Antwort mit Dezimalstellen ist auf 1 % genau richtig).
3. **Lösungsschritte zeigen** zeigt den Lösungsweg Schritt für Schritt mit den Zahlen der Aufgabe (**Nächster Schritt**); **Lösung anzeigen** zeigt die richtigen Werte.
4. **Im Simulator ausprobieren** setzt das System der Aufgabe (mit seinen Polen, Gewichten oder seiner Abtastperiode) in die Einstellungen und zeigt das Feld mit der Antwort (Eigenwerte, Übertragungsfunktion, Steuerbarkeit und Beobachtbarkeit, Zustandsrückführung, Beobachter, digitale Regelung): Vergleichen Sie die von Hand gefundene Antwort mit der des Simulators.

## 9. Speichern und teilen

- **Datei › Link kopieren**: ein Link, dessen Adresse die Einstellungen enthält, in der Form `#lang=…&s=…`. Sein Öffnen startet mit denselben Einstellungen. Die Links der Web-Ausgabe des Lehrbuchs haben dieselbe Form.
- **Datei › In Datei speichern**, **Datei › Datei öffnen**: die Einstellungen in einer JSON-Datei.
- **Datei › Vergleichen und zurücksetzen**: öffnet diesen Teil im Einstellungsfeld, wie in SigmaOmega. **Aktuelle Antwort festhalten** hält die Zeitantwort dieses Moments mit der darüber geschriebenen Beschriftung fest (leer: **Festgehalten 1**, **Festgehalten 2**, …), bis zu vier, wobei die älteste verworfen wird. Die Zeitantwort zeichnet jede festgehaltene Antwort in ihrem Grau unter der aktuellen (Zustände durchgezogen, Aus- und Eingänge gestrichelt, für die gezeigten Arten von Reihen), mit einem Eintrag in der Legende, um eine Änderung einer Verstärkung oder eines Parameters mit vorher zu vergleichen. Die Beschriftung einer festgehaltenen Antwort lässt sich in ihrem Feld ändern, **Festgehaltene löschen** vergisst sie, und **Auf Standardwerte zurücksetzen** setzt alle Einstellungen auf ihre ersten Werte zurück. Festgehaltene Antworten werden nicht in der Datei oder im Link gespeichert.
- **Datei › Name und Aufgabe des Szenarios**: öffnet diesen Teil im Einstellungsfeld, um den **Name** und die **Aufgabe** des Szenarios zu schreiben (eine Leerzeile trennt Absätze). Ist eines davon nicht leer, stehen sie in einem Banner oben auf der Seite, über dem Einstellungsfeld und den Feldern. Sie werden mit den Einstellungen in der Datei und im Link gehalten, sodass man Studierenden ein Szenario mit seiner Aufgabe als Datei oder Link geben kann. **Bearbeiten** im Banner öffnet diesen Teil, **×** verbirgt das Banner (es kommt wieder, wenn Name oder Aufgabe sich ändern), und **Name und Aufgabe löschen** löscht beide.
- **Datei › Auf Standardwerte zurücksetzen**: Alle Einstellungen kehren zu ihren ersten Werten zurück (Name und Aufgabe werden auch gelöscht).
- **Datei › Ergebnisse exportieren**: die Ergebnisse der aktuellen Einstellungen in einer Datei.
  - **Zeitantwort (CSV)**: die Zeit t und eine Spalte für jeden Zustand x, Ausgang y und Eingang u (bezeichnet `x:Symbol`); mit Folgeregelung die Führungsgröße r und die Störung d, mit Beobachter die Schätzung x̂, mit nichtlinearem Modell der Ausgang vor der Linearisierung. Eine Tabellenkalkulation öffnet sie unverändert (UTF-8 mit BOM).
  - **Eigenwerte und Pole (CSV)**: die Eigenwerte von A, die Pole des geschlossenen Kreises, des Beobachters, des ganzen Kreises und die Pole in z der digitalen Regelung, mit Real- und Imaginärteil, |λ|, ζ und ωn.
  - **Frequenzgang (CSV)**: die Kreisfrequenz ω (rad/s), der Betrag (dB) und die Phase (°) dessen, was das Feld **Frequenzgang (Bode-Diagramm)** zeigt (Regelstrecke, geschlossener Kreis oder Kreis), eine Zeile pro Frequenz des Diagramms.
  - **Blockschaltbild (PNG)**, **Blockschaltbild (SVG)**: das Blockschaltbild der Einstellungen als Bild (PNG in doppelter Größe auf Weiß, oder SVG verlustfrei skalierbar), ob sein Feld gezeigt wird oder nicht.
  - **Matrizen (MATLAB/Octave)**, **Matrizen (Python/NumPy)**: A, B, C, D, x(0) und die K, Kz, Nm, L, Q, R, P des Entwurfs und Ts, Ad, Bd, Kd, Ld der digitalen Regelung (soweit verwendet) als Skript.
- **Ein Diagramm als PNG**: Steht der Zeiger über einem Diagramm, erscheint oben rechts eine Schaltfläche **PNG** (3.3). Sie speichert das Diagramm als PNG-Bild auf Weiß.
- In einem Artefakt fragt die Anzeige, bevor sie eine Datei speichert.
- Wählen Sie die Sprache in der Kopfzeile; die Einstellungen bleiben erhalten.

## 10. Das Lehrbuch

Jedes Kapitel von *Hands-On Modern Control* hat Kästen „Probieren Sie es in LambdaPhi“; in der Web-Ausgabe haben sie einen Link, der LambdaPhi mit ihren Einstellungen öffnet.

| Lehrbuch | Funktionen von LambdaPhi |
|---|---|
| Kap. 1–3 | Beispielsysteme, Matrizen, Zeitantwort, Phasenebene, Eigenwerte |
| Kap. 4 | Übertragungsfunktion, Realisierungen in Normalform |
| Kap. 5, 6 | Steuerbarkeit und Beobachtbarkeit, Normalformen |
| Kap. 7 | Zustandsrückführung, Polvorgabe |
| Kap. 8 | Folgeregelungen, Störung, Modellfehler, Entwurfsaufgaben |
| Kap. 9, 10 | Beobachter, Gesamtsystem, Messrauschen |
| Kap. 11 | LQR |
| Kap. 12, 13 | Abtastung, digitale Regelung |
| Kap. 14 | Mehrere Eingänge und mehrere Ausgänge |
