// Standardtexte der bearbeitbaren Infoseiten. Sie gelten, solange im
// Admin-Bereich «Inhalte» nichts gespeichert wurde, und dienen als Vorlage für
// die Struktur: Die Bearbeitungsseite und der Server kennen nur diese Felder.

export const TUTOR_WERDEN_DEFAULTS = {
  intro:
    "Das Herz des Peer Skills Lab sind unsere Tutor:innen. Einmal im Jahr rekrutieren wir deshalb neue Peer-Tutor:innen.",
  requirements: [
    {
      title: "Bestandenes 3. Studienjahr",
      body: "Du kannst dich bewerben, sobald du das 3. Studienjahr Humanmedizin erfolgreich abgeschlossen hast.",
    },
    {
      title: "Teilnahme am Didaktikkurs",
      body: "Der eintägige Didaktikkurs findet jedes Jahr im März statt und ist für alle neu rekrutierten Tutor:innen obligatorisch.",
    },
    {
      title: "Keine Erfahrung nötig",
      body: "Du brauchst keine Erfahrung im Tutorieren, irgendwo müssen alle anfangen.",
    },
  ],
  timeline: [
    {
      month: "Ende September",
      title: "Umfrage bei aktiven Tutor:innen",
      body: "Wir fragen die aktiven Tutor:innen, wer im nächsten Semester weiterhin tutorieren wird, daraus ergibt sich der Bedarf an neuen Tutor:innen.",
    },
    {
      month: "Oktober",
      title: "Vorstand entscheidet Anzahl",
      body: "Der Vorstand legt fest, wie viele neue Tutor:innen in diesem Jahr rekrutiert werden.",
    },
    {
      month: "November",
      title: "Bewerbungsfenster",
      body: "Bewerbung mit Fragebogen und Motivationsschreiben. Link zum Fragebogen: [Platzhalter: Link folgt]",
    },
    {
      month: "Januar – Februar",
      title: "Auswahl & Kontaktierung",
      body: "Wir schauen uns eure Bewerbungen an und melden uns für ein Treffen mit euch.",
    },
    {
      month: "März",
      title: "Didaktikkurs",
      body: "Eintägiger, obligatorischer Didaktikkurs für alle neuen Tutor:innen.",
    },
  ],
  seatsTitle: "Wie viele Tutor:innen werden gesucht?",
  seatsBody:
    "Die Anzahl der neu rekrutierten Tutor:innen wird vom Vorstand jedes Jahr individuell festgelegt, abhängig vom aktuellen Bedarf an Kursen und Kapazitäten. Es gibt also keine fixe Anzahl offener Plätze pro Jahrgang.",
  contactTitle: "Fragen zur Bewerbung?",
  contactBody:
    "Melde dich einfach bei uns, falls du Fragen zur Rekrutierung oder zum Bewerbungsverfahren hast.",
};

export const FAQ_DEFAULTS = {
  intro:
    "Hier findest du Antworten auf die häufigsten Fragen rund um das Peer Skills Lab, unsere Kurse und wie du mitmachen kannst.",
  sections: [
    {
      category: "Allgemeines",
      items: [
        {
          q: "Was ist das Peer Skills Lab?",
          a: "Wir sind ein Verein von Medizinstudierenden, bei dem du praktische Fertigkeiten mithilfe von Peers erarbeiten kannst. Zusätzlich setzen wir uns für eine bessere Lehre an der Fakultät ein und versuchen, gleiche Anstellungsbedingungen für alle studierenden Tutor:innen zu erreichen.",
        },
        {
          q: "Für wen sind die Kurse gedacht?",
          a: "Die Kurse richten sich an alle Studierenden der Humanmedizin in Bern. Du darfst unsere Kurse besuchen, sobald du den kurrikulären Kurs der Universität besucht hast. Dies gilt nicht für ausserkurriculäre Themen wie die fortgeschrittenen Nahttechniken der YSSA.",
        },
        {
          q: "Ist das Peer Skills Lab ein offizieller Teil des Studiums?",
          a: "Nein, wir sind ein weitgehend unabhängiger Verein. Unsere Kurse sind alle freiwillig. Einige kurriculäre Kurse werden jedoch von unseren Tutor:innen unterrichtet.",
        },
      ],
    },
    {
      category: "Kurse & Buchungen",
      items: [
        {
          q: "Wie buche ich einen Kurs?",
          a: "Registriere dich auf unserer Webseite und wähle einen Kurs den du buchen möchtest. So einfach ist es.",
        },
        {
          q: "Bis wann kann ich eine Buchung stornieren?",
          a: "Buchungen können bis 72 Stunden vor Kursbeginn selbstständig unter «Meine Buchungen» storniert werden. Danach meldest du dich bitte direkt per E-Mail bei der Tutor:in des Kurses ab, zum Beispiel bei Krankheit. Den Link dazu findest du beim Kurs.",
        },
        {
          q: "Was passiert, wenn ein Kurs ausgebucht ist?",
          a: "Die Kurse werden wiederholt angeboten. Falls ein Kurs, der dich interessiert, ausgebucht ist, warte, bis eine unserer Tutor:innen oder Tutoren den Kurs erneut ausschreibt.",
        },
        {
          q: "Wie viel kosten die Kurse?",
          a: "Alle unsere Kurse sind für Studierende kostenlos.",
        },
        {
          q: "Wo finden die Kurse statt?",
          a: "Die Kurse finden im BISS der Uni Ziegler statt. Sollten sie an einem anderen Ort stattfinden, werden unsere Tutor:innen dies kommunizieren.",
        },
      ],
    },
    {
      category: "Tutor:innen & Mitmachen",
      items: [
        {
          q: "Wie kann ich selbst Tutor:in werden?",
          a: "Einmal im Jahr rekrutieren wir neue Peer-Tutor:innen. Ablauf, Termine und Voraussetzungen findest du auf unserer Seite „Tutor:in werden“.",
        },
        {
          q: "Welche Voraussetzungen brauche ich, um zu unterrichten?",
          a: "Alle Voraussetzungen stehen auf der Seite „Tutor:in werden“. Erfahrung im Tutorieren brauchst du keine.",
        },
        {
          q: "Wie kann ich dem Verein beitreten?",
          a: "Im Moment sind nur Tutor:innen Mitglieder unseres Vereins.",
        },
      ],
    },
  ],
};

export const ABOUT_DEFAULTS = {
  "heroKicker": "Über uns · seit 2025",
  "heroTitle1": "Peer produced",
  "heroTitle2": "proficiency.",
  "faqButton": "FAQs ansehen",
  "heroBrand": "PeerSkills Lab",
  "heroIntro": "ist ein studentisch geprägtes Lern- und Vernetzungsprojekt, welches praktische Skills in der Medizin auf verständliche und niederschwellige Weise vermittelt. Uns ist wichtig, dass Wissen auf Augenhöhe vermittelt wird: Studierende lernen besonders effektiv im Austausch mit Peers, die sich in derselben Ausbildungsphase befinden. Offenes Fragenstellen, aktives Ausprobieren und das Korrigieren von Fehlern ohne Hemmschwelle sind dabei zentral.",
  "pills": [
    {
      "label": "OSCE-fokussiert"
    },
    {
      "label": "Spaced repetition"
    },
    {
      "label": "Peer-zu-Peer"
    },
    {
      "label": "Non-profit, Verein"
    }
  ],
  "images": [
    {
      "label": "Skills Day",
      "caption": "Optimale Prüfungsvorbereitung",
      "src": "/photos/skills-day.jpg"
    },
    {
      "label": "Venenpunktion",
      "caption": "Praktische Übungsstation",
      "src": "/photos/venenpunktion.jpg"
    },
    {
      "label": "Unsere Peer-Tutor:innen",
      "caption": "Das Team hinter den Kursen",
      "src": "/photos/peer-tutorinnen.jpg"
    }
  ],
  "howKicker": "Wie es funktioniert",
  "howTitle": "Vier Prinzipien,\ndie alles tragen.",
  "steps": [
    {
      "title": "Peers lehren Peers",
      "body": "Dadurch entsteht eine hohe soziale und kognitive Kongruenz, weil Inhalte verständlich, praxisnah und ähnlich der eigenen Denkstruktur erklärt werden."
    },
    {
      "title": "Strategisch wiederholen",
      "body": "Mithilfe von Spaced Repetition werden Inhalte in zeitlich abgestuften Abständen wiederholt, damit Wissen langfristig im Gedächtnis verankert wird."
    },
    {
      "title": "OSCE- und Klinik-nah",
      "body": "Unsere Kurse orientieren sich an den Lernzielen der Universität Bern."
    },
    {
      "title": "Niedrigschwellig & offen",
      "body": "Eintragen, hingehen, üben – und wer selbst unterrichten möchte, kann sich einfach bei uns melden."
    }
  ],
  "statsKicker": "Stand heute",
  "statsTitle": "In Zahlen.",
  "stats": [
    {
      "n": "70",
      "label": "Übungseinheiten",
      "sub": "seit Gründung 2025"
    },
    {
      "n": "15",
      "label": "aktive Peer-Tutor:innen",
      "sub": "ab dem 7. Semester"
    },
    {
      "n": "9",
      "label": "Skill-Stationen",
      "sub": "von Anamnese bis ZVK"
    },
    {
      "n": "94%",
      "label": "empfehlen weiter",
      "sub": "aus 60 Feedback-Bögen"
    }
  ],
  "coursesTitle": "Unsere Kurse",
  "coursesIntro": "Ziel ist es, die praktischen Fertigkeiten zu festigen und ein fundiertes Verständnis für klinische Untersuchungen zu vermitteln.",
  "courses": [
    {
      "name": "CST Abdomen",
      "body": "Im Repetitionskurs 'CST-Abdomen' wird die Untersuchung des Abdomens wiederholt. Neben den Grundlagen der Inspektion, Auskultation, Perkussion und Palpation werden auch spezielle Untersuchungen (z. B. bei Peritonitis oder Appendizitis) thematisiert. Ziel des Kurses ist es, deine praktischen Fertigkeiten zu festigen und dir ein fundiertes Verständnis für die differenzierte Abdomenuntersuchung zu vermitteln."
    },
    {
      "name": "CST HKL",
      "body": "Im Repetitionskurs 'CST-Herzkreislauf' werden die wesentlichen Untersuchungsmethoden des Herzens und des Kreislaufsystems wiederholt und vertieft. Dabei gehst du alle Schritte von der Inspektion über die Perkussion bis hin zur Auskultation und Palpation durch. Das Ziel besteht darin, deine praktischen Fertigkeiten in der Untersuchung des kardiovaskulären Systems zu festigen."
    },
    {
      "name": "CST Lunge",
      "body": "Im Repetitionskurs 'CST-Lunge' wiederholst du die Untersuchung der Lunge und der Atemwege. Dabei gehst du alle Schritte von der Inspektion über die Perkussion bis hin zur Auskultation und Palpation durch. Das Ziel besteht darin, deine praktischen Fertigkeiten in der Untersuchung des respiratorischen Systems zu festigen."
    },
    {
      "name": "CST Bewegungsapparat",
      "body": "Untersuchung von Gelenken und Muskeln – orientiert an häufigen OSCE-Stationen und klinischen Tests."
    },
    {
      "name": "CST Neurologie",
      "body": "Neurologische Grunduntersuchung: Reflexe, Sensibilität, Koordination und Hirnnerven strukturiert üben."
    },
    {
      "name": "CST Gynäkologie",
      "body": "Im Repetitionskurs CST-Gynäkologie werden gynäkologische Untersuchungen wiederholt. Dazu gehören die Brustuntersuchung sowie die Spekulumuntersuchung. Dabei gehst du alle Schritte strukturiert durch. Das Ziel besteht darin, deine praktischen Fertigkeiten in der Gynäkologie zu festigen."
    },
    {
      "name": "Venenpunktion",
      "body": "In unserem Repetitionskurs zur Venenpunktion wiederholen wir die wichtigsten Grundlagen der Blutentnahme und der Anlage eines peripheren Venenkatheters. Dazu gehören auch das vorbereitende Gespräch, die Hygiene und die Technik. Du hast die Gelegenheit, an einem Modell zu üben. Der Kurs wird von erfahrenen Tutor:innen geleitet, die seit mehreren Jahren auch die Erstjahreskurse betreuen."
    },
    {
      "name": "POCUS Notfallsonografie",
      "body": "E-FAST ist eine schnelle Ultraschalluntersuchung bei Traumapatienten, mit der sich freie Flüssigkeit im Abdomen, im Perikard und im Thorax sowie ein Pneumothorax nachweisen lassen. Sie ist lebensrettend in der Notfallversorgung. Bei POCUS Abdomen stehen die Gallenblase, die Nieren und die Harnblase im Mittelpunkt. Mithilfe standardisierter Untersuchungsschritte werden typische Krankheitsbilder erkannt. Aufbauend auf die Kurse 'E-FAST' und 'POCUS Abdomen' vermitteln wir dir theoretische und praktische Ultraschallfertigkeiten anhand der Untersuchung der Aorta, der Vena cava inferior sowie der tiefen Beinvenen. Ausserdem übst du sonografisch gesteuerte Punktionen in In-plane- und Out-of-plane-Technik."
    }
  ],
  "teamKicker": "Köpfe",
  "teamTitle": "Viele Peers,\nein gemeinsames Ziel.",
  "teamText": "Werde ein Teil unseres Teams! Wir sind immer auf der Suche nach motivierten Peer-Tutor:innen, die Lust haben, praktische Skills zu unterrichten. Schreib uns einfach eine Mail oder komm zu einer unserer Vereinssitzungen vorbei.",
  "team": [
    {
      "name": "Elin",
      "role": "Co-Founder",
      "img": "/team/elin.jpg"
    },
    {
      "name": "Zoe",
      "role": "Co-Founder",
      "img": "/team/zoe.jpg"
    },
    {
      "name": "Simon",
      "role": "Co-Founder",
      "img": "/team/simon.jpg"
    },
    {
      "name": "Lorenz",
      "role": "Co-Founder",
      "img": "/team/lorenz.jpg"
    },
    {
      "name": "Anabelle",
      "role": "Vorstand",
      "img": "/team/anabelle.jpg"
    },
    {
      "name": "Mira",
      "role": "Vorstand",
      "img": "/team/mira.jpg"
    },
    {
      "name": "Surya",
      "role": "Vorstand",
      "img": "/team/surya.jpg"
    },
    {
      "name": "Liam",
      "role": "Vorstand",
      "img": "/team/Liam.jpeg"
    },
    {
      "name": "Elena",
      "role": "Peer-Tutorin",
      "img": "/team/elena.jpg"
    },
    {
      "name": "Luzia",
      "role": "Peer-Tutorin",
      "img": "/team/luzia.jpg"
    },
    {
      "name": "Sanna",
      "role": "Vorstand",
      "img": "/team/sanna.jpg"
    }
  ],
  "partnersTitle": "Partner & Unterstützer:innen",
  "partnersIntro": "Das Projekt wird von verschiedenen Partner:innen und Unterstützer:innen gefördert, darunter die Medizinische Fakultät der Universität Bern, BiSS Bern, die Fachschaft Medizin, Alumni Med Bern, YSSA Bern, PEC Bern sowie die Direktion Lehre und Forschung der Inselgruppe. Diese Zusammenarbeit hilft uns, unsere Kurse breit zu verankern und praxisnah zu gestalten.",
  "partners": [
    {
      "name": "Medizinische Fakultät",
      "logo": "/partners/unibern.png",
      "url": "https://www.medizin.unibe.ch"
    },
    {
      "name": "BiSS Bern",
      "logo": "/partners/biss.png",
      "url": "https://cms.biss.iml.unibe.ch"
    },
    {
      "name": "Fachschaft Medizin",
      "logo": "/partners/fsmb.png",
      "url": "https://www.fsmb.ch"
    },
    {
      "name": "Alumni Med Bern",
      "logo": "/partners/logo_alumni_med_bern.png",
      "url": "https://med.alumni.unibe.ch"
    },
    {
      "name": "YSSA Bern",
      "logo": "/partners/yssa.jpg",
      "url": "https://www.yssa-bern.ch/startseite"
    },
    {
      "name": "PEC Bern",
      "logo": "/partners/pec.jpg",
      "url": "https://www.fsmb.ch/paul-ehrlich-contest/"
    },
    {
      "name": "Direktion Lehre und Forschung",
      "logo": "/partners/insel.png",
      "url": "https://inselgruppe.ch/de/die-insel-gruppe/organisation/direktion-lehre-und-forschung"
    }
  ],
  "contactTitle": "Direkt erreichen",
  "contacts": [
    {
      "label": "Allgemein",
      "value": "info@peerskillslab.ch",
      "href": "mailto:info@peerskillslab.ch"
    },
    {
      "label": "Instagram",
      "value": "@peerskillslab",
      "href": "https://www.instagram.com/peerskillslab_bern"
    },
    {
      "label": "LinkedIn",
      "value": "PeerSkills Lab",
      "href": "https://www.linkedin.com/company/112596144"
    }
  ],
  "contactNote": "Melde dich bei uns!"
};

// Rechtsseiten. Abschnitte: Überschrift und Text. Im Text trennt eine Leerzeile
// Absätze, Zeilen mit «- » am Anfang werden zur Aufzählung.
export const IMPRESSUM_DEFAULTS = {
  title: "Impressum",
  intro: "Angaben gemäss schweizerischem Recht",
  sections: [
    { heading: "", body: "Peer Skills Lab\nSimon Schneider\n3010 Bern\nSchweiz\n\nE-Mail: info@peerskillslab.ch" },
    { heading: "Verantwortlich für den Inhalt", body: "Peer Skills Lab\nSimon Schneider" },
    {
      heading: "Haftungsausschluss",
      body: "Die Inhalte dieser Webseite wurden mit grösstmöglicher Sorgfalt erstellt. Dennoch übernehmen wir keine Gewähr für die Richtigkeit, Vollständigkeit oder Aktualität der bereitgestellten Inhalte.\n\nHaftungsansprüche gegen den Betreiber wegen Schäden materieller oder immaterieller Art, welche aus dem Zugriff oder der Nutzung bzw. Nichtnutzung der veröffentlichten Informationen entstanden sind, werden ausgeschlossen, soweit gesetzlich zulässig.",
    },
    {
      heading: "Urheberrechte",
      body: "Die Inhalte und Werke auf dieser Webseite unterliegen dem schweizerischen Urheberrecht. Jegliche Vervielfältigung, Bearbeitung oder Verbreitung ausserhalb der gesetzlichen Grenzen bedarf der vorherigen schriftlichen Zustimmung des jeweiligen Rechteinhabers.",
    },
    { heading: "Hosting", body: "Diese Webseite wird bei Microsoft Azure gehostet." },
    {
      heading: "Kontakt",
      body: "Bei Fragen zu dieser Webseite oder den angebotenen Kursen kontaktieren Sie uns bitte per E-Mail unter:\n\ninfo@peerskillslab.ch",
    },
  ],
  footnote: "",
};

export const DATENSCHUTZ_DEFAULTS = {
  title: "Datenschutzerklärung",
  intro: "",
  sections: [
    {
      heading: "1. Allgemeine Hinweise",
      body: "Der Schutz Ihrer persönlichen Daten ist uns ein wichtiges Anliegen. In dieser Datenschutzerklärung informieren wir Sie darüber, welche personenbezogenen Daten beim Besuch dieser Webseite erhoben und wie diese verwendet werden.\n\nDiese Webseite richtet sich an Nutzerinnen und Nutzer in der Schweiz und unterliegt dem schweizerischen Datenschutzgesetz (DSG).",
    },
    { heading: "2. Verantwortliche Stelle", body: "Peer Skills Lab\n3010 Bern\nSchweiz\n\nE-Mail: info@peerskillslab.ch" },
    {
      heading: "3. Erhebung und Verarbeitung personenbezogener Daten",
      body: "Beim Besuch dieser Webseite können personenbezogene Daten erhoben werden. Personenbezogene Daten sind Informationen, mit denen eine Person identifiziert werden kann.\n\nDies betrifft insbesondere Daten, die Sie uns freiwillig über das Buchungssystem für Kurse mitteilen, beispielsweise:\n\n- Vorname und Nachname\n- E-Mail-Adresse\n- Studienbezogene Angaben\n- Buchungsinformationen\n\nDie Daten werden ausschliesslich zur Organisation und Durchführung der angebotenen Kurse verwendet.",
    },
    {
      heading: "4. Buchungssystem",
      body: "Für die Anmeldung zu Kursen werden die von Ihnen eingegebenen Daten verarbeitet, um:\n\n- Kursbuchungen zu verwalten\n- Teilnehmerlisten zu führen\n- organisatorische Informationen zu versenden\n\nDie Nutzung der Kurse ist für Studierende kostenlos.\n\nIhre Daten werden nicht an Dritte verkauft oder zu Werbezwecken verwendet.",
    },
    {
      heading: "5. Hosting",
      body: "Diese Webseite wird bei Microsoft Azure (Rechenzentrum in Schweden) gehostet. Beim Besuch der Webseite werden durch den Hostinganbieter automatisch technische Informationen in sogenannten Server-Logfiles gespeichert. Dazu gehören beispielsweise:\n\n- IP-Adresse\n- Datum und Uhrzeit des Zugriffs\n- verwendeter Browser\n- Betriebssystem\n- aufgerufene Seiten\n\nDiese Daten dienen der technischen Sicherheit und dem stabilen Betrieb der Webseite.",
    },
    {
      heading: "6. Cookies",
      body: "Diese Webseite verwendet nur technisch notwendige Cookies, soweit dies für den Betrieb der Seite erforderlich ist.\n\nEs werden keine Analyse-, Tracking- oder Marketing-Cookies eingesetzt.",
    },
    {
      heading: "7. Weitergabe von Daten",
      body: "Personenbezogene Daten werden grundsätzlich nicht an Dritte weitergegeben, ausser wenn dies gesetzlich vorgeschrieben ist oder zur Durchführung der angebotenen Leistungen notwendig ist.",
    },
    {
      heading: "8. Datensicherheit",
      body: "Wir treffen angemessene technische und organisatorische Sicherheitsmassnahmen, um Ihre personenbezogenen Daten vor Verlust, Missbrauch oder unberechtigtem Zugriff zu schützen.",
    },
    {
      heading: "9. Rechte der betroffenen Personen",
      body: "Nach dem schweizerischen Datenschutzgesetz haben Sie das Recht:\n\n- Auskunft über gespeicherte personenbezogene Daten zu erhalten\n- die Berichtigung unrichtiger Daten zu verlangen\n- die Löschung Ihrer Daten zu verlangen, sofern keine gesetzliche Aufbewahrungspflicht besteht\n\nAnfragen hierzu können an die oben genannte Kontaktadresse gerichtet werden.",
    },
    {
      heading: "10. Automatische E-Mails",
      body: "Für Bestätigungscodes bei der Registrierung, Mails zum Zurücksetzen des Passworts und Erinnerungen vor gebuchten Kursen nutzen wir Microsoft Azure Communication Services. Die Daten werden in der Schweiz gespeichert. Dafür werden Ihre E-Mail-Adresse, Ihr Name und die Kursangaben (Titel, Datum, Zeit, Ort) verwendet. Die Erinnerung erhalten Sie automatisch vor jedem gebuchten Kurstermin.",
    },
    {
      heading: "11. Benutzerkonto und Bestätigung der E-Mail-Adresse",
      body: "Nach der Registrierung senden wir Ihnen einen Bestätigungscode an Ihre E-Mail-Adresse. Damit prüfen wir, dass die Adresse Ihnen gehört. Dasselbe gilt, wenn Sie Ihre E-Mail-Adresse im Profil ändern.\n\nKonten, die nicht innerhalb von 7 Tagen bestätigt werden, löschen wir automatisch.\n\nWird ein Konto gelöscht, entfernen wir die Buchungen für kommende Kurse. Buchungen vergangener Kurse bleiben ohne Name und E-Mail-Adresse für die Statistik erhalten.",
    },
    {
      heading: "12. Offene Stellen",
      body: "Interne Stellenangebote sehen nur eingeloggte Personen. Bewerbungen senden Sie per E-Mail an die angegebene Adresse. Auf der Webseite selbst speichern wir dazu keine Daten.",
    },
    {
      heading: "13. Änderungen",
      body: "Wir behalten uns vor, diese Datenschutzerklärung jederzeit anzupassen, damit sie den aktuellen rechtlichen Anforderungen entspricht oder Änderungen unserer Leistungen berücksichtigt.",
    },
  ],
  footnote: "Stand: Dezember 2026",
};

// Kleine Texte an verschiedenen Stellen der Webseite
export const TEXTS_DEFAULTS = {
  loginSubtitle: "Peer-to-Peer Clinical Skills Training",
  noCoursesFound: "Keine Kurse gefunden. Versuche es mit einer anderen Suche oder Kategorie.",
  noJobs: "Zurzeit keine offenen Stellen.",
  jobsIntro: "Interne Stellen im Peer Skills Lab.",
  footerName: "Peer Skills Lab",
};
