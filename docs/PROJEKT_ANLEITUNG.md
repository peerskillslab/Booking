# Peer Skills Lab – Anleitung für die Weiterbetreuung der Webseite

Diese Anleitung ist für die Person, die die Buchungs-Webseite in Zukunft betreut.
Sie erklärt in einfachen Worten:

1. was regelmässig oder bald zu tun ist (To-do-Liste),
2. wie die einzelnen Funktionen der Webseite funktionieren,
3. welche Programme und Zugänge man braucht.

Vieles lässt sich direkt auf der Webseite erledigen, **ohne Programmieren**. Code braucht es
nur für neue Funktionen, ein anderes Aussehen oder Fehlerbehebungen.

Stand: Dezember 2026

---

## Teil 1: To-do-Liste

### Gleich zu Beginn (einmalig)

- [ ] **Zugänge übernehmen und sicher ablegen**, am besten in einem Passwort-Manager, nie per Mail oder Chat:
  - Azure (dort läuft die Webseite, die Datenbank und der Mailversand)
  - GitHub (dort liegt der Programmcode: `peerskillslab/Booking`)
  - Hostpoint (dort ist die Domain `peerskillslab.ch` registriert, mit den DNS-Einträgen für die Mails)
  - ein eigenes Admin-Konto auf der Webseite
- [ ] **Sich selbst die Zusatzrechte geben lassen**: «Inhalte» und «Jobs». Das macht eine Person,
  die diese Rechte schon hat, unter Admin → Nutzer:innen.
- [ ] **Einstellungen kontrollieren** unter Admin → Einstellungen: Stornofrist, Erinnerungsmails,
  Kontakt-Mail, Bewerbungs-Mail und Stundenansatz für den Lohn.
- [ ] **Impressum und Datenschutz kontrollieren** unter Admin → Seiten & Texte. Dort stehen Namen und
  Adressen der verantwortlichen Personen. Bei einem Wechsel im Vorstand anpassen.
- [ ] **Testen, ob Mails ankommen**: auf der Webseite «Passwort vergessen» mit der eigenen Adresse ausprobieren.

### Regelmässig

| Wann | Was |
|---|---|
| Jedes Semester | Unter Admin → Nutzer:innen prüfen, wer Admin oder Tutor:in ist. Ehemalige zurückstufen. |
| Jedes Semester | Kursrechte der Tutor:innen prüfen (Knopf «Kurse: x von y»). |
| Jedes Semester | Texte auf «Über uns», «Tutor:in werden» und FAQ aktualisieren (Team, Zahlen, Fotos). |
| Monatlich | Unter Admin → Statistiken die Excel-Exporte herunterladen, falls ihr die Zahlen aufbewahren wollt. |
| Jährlich | Domain `peerskillslab.ch` bei Hostpoint verlängern (sonst funktionieren auch die Mails nicht mehr). |
| Jährlich | Azure-Kosten im Azure-Portal anschauen (Kostenverwaltung). |
| Jährlich | Programmpakete aktualisieren lassen (Sicherheitsupdates). Das braucht eine Person, die programmieren kann. |
| Nach jeder Änderung am Code | Die Webseite kurz im Browser durchklicken. Es gibt keine automatischen Tests. |

### Offene Punkte (sollten bei Gelegenheit erledigt werden)

Wichtig:
- [ ] **Wiederherstellung üben**: Die Datenbank (`peerskills-pg-aa7d0f-v3`) sichert sich automatisch, die Sicherungen
  bleiben 35 Tage. Einmal im Azure-Portal eine Wiederherstellung in eine Test-Datenbank durchspielen.
- [ ] **Datenschutzerklärung ergänzen** (unter Admin → Seiten & Texte → Datenschutz): automatische Mails über
  Microsoft Azure (Datenstandort Schweiz), Kurs-Erinnerungen und die Seite «Offene Stellen» erwähnen.
- [ ] **Registrierung ist für alle offen**: Jede echte E-Mail-Adresse kann ein Konto erstellen (sie muss mit Code
  bestätigt werden). Falls trotzdem Spam-Konten auftauchen: auf Uni-Adressen beschränken.

Nützlich:
- [ ] **Eigene Adresse für die Webseite**: Heute läuft sie unter einer langen Azure-Adresse. Schöner wäre z. B.
  `kurse.peerskillslab.ch`. Das braucht einen DNS-Eintrag bei Hostpoint und eine Einstellung in Azure.
- [ ] **DMARC-Eintrag** bei Hostpoint ergänzen (Schutz gegen gefälschte Mails mit unserer Adresse, verbessert die Zustellung).
- [ ] **Automatisches Live-Schalten** (z. B. mit GitHub Actions), damit nicht jede Änderung von Hand hochgeladen werden muss.
- [ ] **Noch fest im Code** und deshalb nicht über die Webseite änderbar:
  - Link zum Feedback-Formular nach dem Kurs (Microsoft Forms, in `MyBookings.jsx`)
  - Empfänger der Raumreservation (`RoomReservationDialog.jsx`)
- [ ] **FAQ und Stornofrist**: Die FAQ nennt «72 Stunden» als normalen Text. Wird die Stornofrist geändert,
  muss die FAQ-Antwort von Hand angepasst werden.
- [ ] **Alte Kursbeschreibungen**: Kurse, die vor November 2026 ausgeschrieben wurden, haben noch Texte in der Sie-Form.
- [ ] **Ungenutzte Tabelle** `course_feedbacks` in der Datenbank: entweder nutzen oder entfernen.
- [ ] **Lokale Einstellungsdatei aufräumen**: `server/.env` auf dem bisherigen Computer zeigt auf eine alte Test-Datenbank
  und enthält noch alte iCloud-Mail-Einstellungen. Nicht für Tests mit echten Daten verwenden.
- [ ] **PDF-Version dieser Anleitung** (`docs/Webseite_Anleitung_ToDo.pdf`) nach Änderungen an dieser Datei neu erstellen.

---

## Teil 2: Die Funktionen der Webseite

### Wer sieht was?

| Rolle | Was die Person kann |
|---|---|
| **Ohne Login** | «Über uns», «Tutor:in werden», FAQ, Impressum, Datenschutz. Der Knopf «Offene Stellen» führt zum Login. |
| **Studierende** | Kurse ansehen und buchen, eigene Buchungen verwalten und abmelden, eigene Statistik, offene Stellen ansehen. |
| **Tutor:innen** | Zusätzlich: eigene Kurse verwalten, Kurse aus Vorlagen ausschreiben (nur für erlaubte Kategorien), Teilnehmende und Anwesenheit. |
| **Admins** | Zusätzlich: der Bereich **Admin** in der Seitenleiste. |

Admins können zwei **Zusatzrechte** bekommen:
- **Inhalte**: Texte, Mails und Einstellungen der Webseite ändern.
- **Jobs**: Stellenausschreibungen erstellen.

Nur wer ein Zusatzrecht selbst hat, kann es anderen geben. Die letzte Person mit einem Recht kann es nicht verlieren,
damit nie alle ausgesperrt sind.

### Für Studierende

- **Registrieren**: Nach der Registrierung kommt ein 6-stelliger Code per Mail (15 Minuten gültig).
  Erst mit dem Code ist das Konto freigeschaltet. Bis dahin führt jede Seite zur Code-Eingabe.
  - «Code erneut senden» geht nach 60 Sekunden. Nach 5 falschen Versuchen braucht es einen neuen Code.
  - Unbestätigte Konten werden nach 7 Tagen automatisch gelöscht.
  - Wer über «Passwort vergessen» ein neues Passwort setzt, gilt ebenfalls als bestätigt.
- **Kurs buchen**: In der Kursübersicht einen Kurs anklicken und «Buchen» wählen.
- **Abmelden**: Unter «Meine Buchungen», bis zur Stornofrist (Standard: 72 Stunden vor Kursbeginn).
  Danach geht es nur noch per Mail an die Tutor:in. Die Seite zeigt dann einen gelben Hinweis mit Mail-Link.
- **Erinnerung**: Automatisch per Mail vor jedem Kurstermin (Standard: 24 Stunden vorher).
- **Passwort vergessen**: Auf der Login-Seite. Man bekommt eine Mail mit einem Link, der 1 Stunde gilt.
- **Offene Stellen**: Interne Jobs ansehen. «Bewerben» öffnet eine Mail an die Bewerbungsadresse.
- **Profil**: Name, Studienjahr und Passwort ändern. Eine neue E-Mail-Adresse (= Login) muss man mit dem
  aktuellen Passwort bestätigen. Danach kommt ein Code an die neue Adresse, bis dahin ist das Konto gesperrt.

### Für Tutor:innen

- **Kurs ausschreiben**: Vorlage wählen, Datum und Zeit eintragen, «Ausschreiben».
  - Tutor:innen schreiben immer in eigenem Namen aus. Eine andere Tutor:in eintragen oder wechseln können nur Admins.
  - Bild-Adressen müssen mit `https://` beginnen.
  - Das Datum tippt man als `21.11.2026` oder `21.11.`, oder man wählt es im Kalender.
  - Die Zeit tippt man als `18:15` oder `1815`. «bis» füllt sich mit der Kursdauer selbst aus.
  - Fehlt etwas, steht unter dem Knopf, was noch fehlt.
- **Meine Kurse**: Teilnehmende ansehen, Anwesenheit eintragen, Raum reservieren.
- Welche Kurse jemand ausschreiben darf, legt ein Admin fest (siehe «Nutzer:innen»).

### Für Admins: der Bereich «Admin»

In der Seitenleiste gibt es einen Knopf **Admin**. Er öffnet eine Übersicht mit allen Verwaltungsfunktionen.
Auf jeder Unterseite führt oben «Admin ›» zurück zur Übersicht.

**Kurse & Personen**

- **Kurse verwalten**: Alle Kurse ansehen, bearbeiten, absagen und Teilnehmende sehen.
  Beim Absagen zeigt die Seite die Mailadressen der Angemeldeten, damit man sie informieren kann.
- **Nutzer:innen**: Rolle ändern (Student:in, Tutor:in, Admin).
  - Bei Tutor:innen legt der Knopf **«Kurse: x von y»** fest, welche Kategorien sie ausschreiben dürfen.
  - Bei Admins setzt man hier die Häkchen für die Zusatzrechte **«Inhalte bearbeiten»** und **«Jobs»**.
  - **Löschen**: Buchungen für kommende Kurse werden freigegeben. Buchungen vergangener Kurse bleiben
    ohne Namen erhalten, damit die Statistik stimmt.
- **Kategorien**: Kursarten (z. B. «CST Abdomen», «POCUS»).
  - Anlegen, umbenennen, Reihenfolge ändern und deaktivieren.
  - Eine Kategorie mit bestehenden Kursen kann nicht gelöscht werden. Man deaktiviert sie stattdessen.
- **Statistiken**: Zahlen pro Monat.
  - Beim **Excel-Export** wählt man den Zeitraum mit «Von» und «Bis» (Standard: aktueller Monat)
    oder per Schnellwahl (Dieser Monat, Letzter Monat, Dieses Semester, Dieses Jahr).
    Jede Zeile nennt den Monat des Kurses.
  - **«Excel Kurse»**: alle Kurse im Zeitraum mit Anzahl Teilnehmender.
  - **«Excel Teilnehmende»**: wer welchen Kurs besucht hat (Name und Studienjahr).
  - Kästchen **«Nur stattgefundene Kurse»**: nur Kurse, die vorbei sind und mindestens 3 Teilnehmende hatten.
  - Kästchen **«YSSA-Kurse ausschliessen»**: lässt Kurse der Kategorie YSSA in allen drei Exporten weg.
  - **«Excel Lohn»**: Stunden × Stundenansatz pro Tutor:in, nur stattgefundene Kurse.
    Die Stunden kommen aus der Kurszeit jedes Termins (z. B. 10:00 – 12:00 = 2 h), Zusatztermine zählen einzeln.
    Am Ende stehen Summen pro Tutor:in und Monat und ein Total.
    Zeilen mit «Zeit fehlt – bitte prüfen» haben keine Endzeit und keine Dauer: von Hand ergänzen.
  - Die Dateien lassen sich in Excel öffnen.
- **Jobs verwalten** (Zusatzrecht «Jobs»): Stellen erstellen, bearbeiten, löschen oder als Entwurf speichern.
  Nach Ablauf der Bewerbungsfrist verschwindet eine Stelle automatisch. Nur eingeloggte Personen sehen die Stellen.

**Webseite** (Zusatzrecht «Inhalte»)

- **Seiten & Texte**:
  - Seiten: Über uns, Tutor:in werden, FAQ, Impressum, Datenschutz.
  - Kleine Texte: z. B. Untertitel auf der Login-Seite und Fusszeile.
  - Links ist das Formular, rechts eine Vorschau der echten Seite.
  - **«Speichern»** schaltet die Änderung sofort live.
  - **«Auf Standardtexte zurücksetzen»** stellt den ursprünglichen Text wieder her.
  - **Fotos und Logos** (Team, Partner) lädt man hier direkt hoch. Sie werden automatisch verkleinert.
  - Bei Impressum und Datenschutz gilt: Eine Leerzeile trennt Absätze, Zeilen mit «- » am Anfang werden zur Aufzählung.
- **Mails**: Betreff und Text der Erinnerungsmail, der Passwort-Mail und der Mail mit dem Bestätigungscode.
  - Platzhalter in geschweiften Klammern werden automatisch ersetzt:
    `{Name}`, `{Kurs}`, `{Datum}`, `{Zeit}`, `{Ort}`, `{Tutor:in}`, `{Kontakt}`, `{Link}`.
  - In der Passwort-Mail muss `{Link}` vorkommen, in der Code-Mail `{Code}`.
- **Einstellungen**:
  - **Stornofrist** in Stunden (Standard 72).
  - **Erinnerungsmails** an oder aus, und wie viele Stunden vorher (Standard 24).
  - **Kontakt-Mail** (Fusszeile, Kontaktkästen).
  - **Bewerbungs-Mail** (für offene Stellen).
  - **Stundenansatz Tutor:innen** in CHF (Standard 30), für den Lohn-Export in der Statistik.

### Automatische Mails

Die Webseite verschickt Mails selbst, über **Azure Communication Services** mit dem Absender
`noreply@peerskillslab.ch`:
- Bestätigungscode bei der Registrierung und bei einer neuen Mailadresse
- Passwort zurücksetzen (höchstens 3 Mails pro Adresse und Stunde)
- Erinnerung vor jedem Kurstermin (jeder Termin nur einmal)

**Schutz vor Bots** bei der Registrierung, unsichtbar für echte Personen:
- Ein verstecktes Feld, das nur Programme ausfüllen.
- Eine Mindestzeit von 3 Sekunden zwischen dem Öffnen des Formulars und dem Absenden.
- Dazu begrenzt die Webseite die Zahl der Versuche pro IP-Adresse (Login, Registrierung, Passwort vergessen).
- Wer sein Passwort ändert oder zurücksetzt, wird auf allen anderen Geräten abgemeldet.
- Höchstens 3 neue Mailadressen pro Stunde und Konto.

Damit das funktioniert, braucht es bei Hostpoint vier DNS-Einträge für `peerskillslab.ch`:
1× `ms-domain-verification`, den SPF-Eintrag und 2× DKIM. **Diese Einträge nicht löschen.**
Auf Antworten an `noreply@` reagiert niemand.

---

## Teil 3: Programme und Zugänge

### Für die tägliche Betreuung (ohne Programmieren)

Es braucht nur:
- einen **Webbrowser** (Chrome, Safari, Firefox, Edge)
- ein **Admin-Konto** auf der Webseite, mit den Zusatzrechten «Inhalte» und «Jobs»

Damit lassen sich Texte, Fotos, Mails, Einstellungen, Kategorien, Rechte, Jobs und Kurse verwalten.

### Für Änderungen am Programmcode

| Programm | Wozu | Woher |
|---|---|---|
| **Visual Studio Code** | Code ansehen und bearbeiten | code.visualstudio.com |
| **Git** und ein **GitHub-Konto** mit Zugriff auf `peerskillslab/Booking` | Code herunterladen und Änderungen speichern | git-scm.com, github.com |
| **Node.js** (Version 23 oder neuer) | Die Webseite auf dem eigenen Computer starten und bauen | nodejs.org |
| **Docker Desktop** | Nötig zum Live-Schalten | docker.com |
| **Azure CLI** (`az`) und ein Azure-Zugang zur Ressourcengruppe `peerskills-rg` | Live-Schalten, Einstellungen in Azure | learn.microsoft.com/cli/azure |
| optional **Claude Code** | KI-Assistent, der Änderungen am Code vornehmen und erklären kann | claude.com |

Zugänge im Browser:
- **Azure-Portal** (portal.azure.com): Webseite, Datenbank, Mail-Dienst, Kosten
- **Hostpoint Control Panel**: Domain und DNS-Einträge
- **GitHub**: Code und Verlauf aller Änderungen

### Wo liegt was?

| Was | Wo |
|---|---|
| Webseite (live) | Azure Container App `peerskills` in der Ressourcengruppe `peerskills-rg` (Region Schweden) |
| Adresse | https://peerskills.agreeableground-97fa1669.swedencentral.azurecontainerapps.io |
| Datenbank | Azure PostgreSQL `peerskills-pg-aa7d0f-v3` |
| Mailversand | Azure Communication Services `peerskills-comm` und `peerskills-email` (Datenstandort Schweiz) |
| Programmcode | GitHub `peerskillslab/Booking` |
| Domain und DNS | Hostpoint, `peerskillslab.ch` |
| Geheime Schlüssel (Datenbank, Login, Mail) | Azure-Portal → Container App `peerskills` → «Secrets» |

### Eine Änderung am Code live schalten

1. Docker Desktop starten.
2. Im Terminal anmelden: `az login`
3. Im Projektordner ausführen:
   ```bash
   bash deploy-azure-local.sh update
   ```
   Das dauert etwa 5 bis 10 Minuten. Danach die Seite neu laden und kurz durchklicken.

> **Achtung:** Das Wort **`update`** nie weglassen. Ohne `update` versucht das Skript, alles neu aufzusetzen,
> und setzt dabei das Datenbank-Passwort zurück.

### Die Webseite auf dem eigenen Computer ausprobieren

1. Code herunterladen: `git clone https://github.com/peerskillslab/Booking.git`
2. Pakete installieren: in den Ordnern `server/` und `peer-skills-lab-kurse/` je `npm install` ausführen.
3. Eine Datei `server/.env` anlegen mit `DATABASE_URL` (eine **Test**-Datenbank, nicht die echte), `JWT_SECRET` und `PORT=3001`.
4. `./dev-start.sh` startet die Testversion, `./dev-stop.sh` beendet sie. Sie läuft dann auf http://localhost:5173.
5. Ein erstes Admin-Konto für die Testversion: `cd server && node create-admin.js admin@test.ch "Name" passwort`

### Kurze Technik-Übersicht (für Entwickler:innen)

- **Frontend**: React mit Vite, Ordner `peer-skills-lab-kurse/`. Neue Seite: Datei in `src/pages/`, Route in `src/App.jsx`.
- **Backend**: Node.js mit Express, Ordner `server/`. Schnittstellen in `server/routes/`.
- **Datenbank**: PostgreSQL. Aufbau in `server/db/schema.sql`, wird bei jedem Start ausgeführt
  (nur `IF NOT EXISTS`, Kommentare ohne Strichpunkt `;`). Datenänderungen als Migration in `server/db/database.js`.
- **Bearbeitbare Inhalte**: Tabelle `site_content`.
  - Standardtexte der Seiten liegen in `src/content/defaults.js`.
  - Die Standards für Einstellungen und Mails liegen in `server/siteSettings.js`.
  - Neue Seite: Schlüssel in `server/routes/content.js` (`ALLOWED_KEYS`) und Formular in `src/pages/AdminContent.jsx` eintragen.
- **Rechte**: Der Schutz liegt im Backend (`server/middleware/`), das Frontend blendet nur Knöpfe aus.
- **Sicherheits-Header** in `server/index.js`. Die Content Security Policy erlaubt nur Skripte der eigenen Seite,
  Schriften von Google Fonts und Bilder von https-Adressen. **Wer einen neuen externen Dienst einbindet**
  (z. B. ein Skript, eine Karte, ein Video), muss ihn dort ergänzen, sonst blockiert der Browser ihn.
- **Datenbank-Zugang**: Nur Azure-Dienste dürfen zur Datenbank. Für direkten Zugriff vom eigenen Computer
  im Azure-Portal kurz die eigene IP freigeben und danach wieder löschen.
- **Tutor:in mit Kurs verknüpfen**: immer über `instructor_email`, nie über den Namen.
- **Erinnerungen**: Sie laufen alle 15 Minuten im Server selbst (`server/reminders.js`). Das funktioniert, weil immer genau eine Instanz läuft.
- **Herkunft**: Die Seite wurde ursprünglich mit «Base44» gebaut. Darum heissen manche Dinge im Code anders, als man erwarten würde.
