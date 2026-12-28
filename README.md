# Zeitkonto

Ein minimalistisches Widget für den Android-Startbildschirm (Claude-App): einchecken, auschecken, Stand sehen.

- `widget.js`, `widget.json`: das Widget
- `vorlage/`: die neutrale Version zum Weitergeben

Im Code stehen keine Stempelzeiten. Sie liegen nur auf dem Handy der Person, die das Widget nutzt.

## Voraussetzungen

- Android 12 oder neuer und die neueste Claude-App mit Claude-Konto
- Google Drive in Claude verbunden (für den monatlichen Export)

## Einrichten

Widget auf dem Startbildschirm gedrückt halten und „Einstellungen“ oder den Stift wählen:

| Einstellung | Bedeutung |
|---|---|
| Arbeitsbeginn, Arbeitsende | Tägliches Soll von Montag bis Freitag. Eine Pause wird nicht abgezogen: Bei 9 bis 17 Uhr sind es 8 Stunden. |
| Übertrag (Stunden) | Bisheriger Stand, auch negativ, z. B. 12,5 oder -4 |
| Feiertage | Bundesland |
| 24. und 31.12. frei | An beiden Tagen gibt es kein Soll |
| Hintergrundbild | Drei Frauen, Blätter, Hügel oder ohne Bild |

## Benutzen

- **Einchecken und auschecken**, auch mehrmals am Tag. Für eine Pause auschecken und danach wieder einchecken.
- **Nachtragen:** auf den kleinen Stift neben „Zeitkonto“ tippen, z. B. `28.12. 8:00-14:00`, `gestern 18-19:30`, `heute 8-14, 18-19`.
- **Überstunden abbauen:** `5.1. Abbau`. Einen Tag entfernen: `5.1. löschen`.
- **Urlaub und Krankheit** nicht eintragen: Tage ohne Eintrag ändern den Stand nicht.
- **Export:** im großen Format auf „Exportieren“ tippen. Das legt eine Google-Tabelle für den Monat in Google Drive an, die sich als Excel herunterladen lässt.

Gespeicherte Zeiten können verloren gehen, etwa beim Abmelden oder beim Wechsel des Handys. Der monatliche Export ist die Sicherung.
