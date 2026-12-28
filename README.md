# Zeitkonto

Arbeitszeit dokumentieren: einchecken, auschecken, Stand sehen. Als Web-App für iPhone und Android ohne Konto, oder als Widget in der Claude-App.

- `docs/`: die Web-App, unabhängig von Claude
- `widget.js`, `widget.json`: das Widget
- `vorlage/`: die neutrale Version zum Weitergeben

## Web-App (iPhone und Android, ohne Konto)

Im Browser öffnen und auf den Startbildschirm legen:

- **iPhone:** in Safari „Teilen“, dann „Zum Home-Bildschirm“. Erst danach eintragen, denn Safari und die App speichern getrennt.
- **Android:** im Menü von Chrome „Zum Startbildschirm hinzufügen“. Langes Tippen auf das Symbol bietet Einchecken und Auschecken direkt an.

Alle Zeiten bleiben im Browser auf dem Gerät. Beim Löschen der Browserdaten sind sie weg; in den Einstellungen gibt es eine Sicherung. Die Monatstabelle ist eine CSV-Datei, die Excel öffnet.

# Widget für die Claude-App (Android)

Im Code stehen keine Stempelzeiten. Sie liegen nur auf dem Handy der Person, die das Widget nutzt.

## Voraussetzungen

- Android 12 oder neuer und die neueste Claude-App
- Claude-Abo (Pro, Max oder Ultra); die Widget-Funktion ist in der Beta-Phase
- Google Drive in Claude verbunden (für den monatlichen Export)

## Installieren

Fertige Widgets lassen sich in Claude derzeit nicht direkt teilen. Jede Person lässt sich aus den Dateien ihr eigenes erstellen:

1. `widget.js` und `widget.json` aus dem Ordner [`vorlage`](vorlage) herunterladen.
2. In der Claude-App auf Android einen neuen Chat öffnen und beide Dateien anhängen.
3. Schreiben: „Erstelle daraus mein Android-Widget. Übernimm den Code unverändert.“
4. Wenn „Erlauben“ erscheint, antippen (nötig für Google Drive), dann „Zum Startbildschirm hinzufügen“.

## Einrichten

Widget auf dem Startbildschirm gedrückt halten und „Einstellungen“ oder den Stift wählen:

| Einstellung | Bedeutung |
|---|---|
| Arbeitsbeginn, Arbeitsende | Tägliches Soll von Montag bis Freitag. Eine Pause wird nicht abgezogen: Bei 9 bis 17 Uhr sind es 8 Stunden. |
| Übertrag (Stunden) | Bisheriger Stand, auch negativ, z. B. 12,5 oder -4 |
| Feiertage | Bundesland |
| 24. und 31.12. frei | An beiden Tagen gibt es kein Soll |
| Hintergrundbild | Eigene Zeichnungen, ohne Bild oder (in der Vorlage) eines von fünf Gemälden |

## Benutzen

- **Einchecken und auschecken**, auch mehrmals am Tag. Für eine Pause auschecken und danach wieder einchecken.
- **Nachtragen:** auf den kleinen Stift neben „Zeitkonto“ tippen, z. B. `28.12. 8:00-14:00`, `gestern 18-19:30`, `heute 8-14, 18-19`.
- **Überstunden abbauen:** `5.1. Abbau`. Einen Tag entfernen: `5.1. löschen`.
- **Urlaub und Krankheit** nicht eintragen: Tage ohne Eintrag ändern den Stand nicht.
- **Export:** im großen Format auf „Exportieren“ tippen. Das legt eine Google-Tabelle für den Monat in Google Drive an, die sich als Excel herunterladen lässt.

Gespeicherte Zeiten können verloren gehen, etwa beim Abmelden oder beim Wechsel des Handys. Der monatliche Export ist die Sicherung.

## Gemälde in der Vorlage

Gemeinfreie Werke aus dem Metropolitan Museum of Art (Open Access, CC0), verkleinert und zugeschnitten:

- Marie Denise Villers, *Marie Joséphine Charlotte du Val d'Ognes*, 1801 („Die Zeichnerin“)
- Adélaïde Labille-Guiard, *Self-Portrait with Two Pupils*, 1785 („Die Malerin“)
- Berthe Morisot, *The Pink Dress*, um 1870 („Das rosa Kleid“)
- Berthe Morisot, *Young Woman Knitting*, um 1883 („Im Garten“)
- Élisabeth Louise Vigée Le Brun, *Julie Le Brun Looking in a Mirror*, 1787 („Der Spiegel“)
