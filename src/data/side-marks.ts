/**
 * Markierungen: Welche Zutaten und Schritte eines Hauptrezepts gehören zur Beilage? (Rezept-Id → höchstens eine je Platz)
 * Nur markierte Gerichte haben tauschbare Beilagen. Zusammenbau: `composeEntry` in src/sides.ts, Prüfung: `npm run check-data`.
 *
 * So markierst du ein Rezept:
 * 1. Die Beilage braucht eigene Schritte. Steckt sie mit etwas anderem in einem Schritt („Klöße garen, Braten aufschneiden“),
 *    den Schritt teilen. Der letzte Schritt (Anrichten) bleibt stehen und nennt die Beilage nicht („mit der Sauce anrichten“).
 * 2. Klassische Schritte (recipes-*.ts) und Geräte-Schritte (device-steps/*.ts) müssen gleich viele sein und sich Schritt für
 *    Schritt entsprechen, denn `steps` gilt für beide.
 * 3. Eintrag hier:
 *      slot   'saettigung' (Klöße, Kartoffeln, Nudeln, Reis, Brot) oder 'gemuese'
 *      is     Beilage aus beilagen.ts, die dem Original entspricht (wird sie gewählt, bleibt das Rezept unverändert)
 *      label  Name im Original, wenn er vom Titel der Beilage abweicht
 *      parts  Zutaten der Beilage, Namen wie in der Zutatenliste. Braucht das Gericht einen Teil selbst: `amount` = Anteil der
 *             Beilage in der Einheit der Zeile (2 Zwiebeln, eine davon im Knödel → { name: 'Zwiebel', amount: 1 })
 *      steps  Nummern der Schritte, ab 0 gezählt
 *    Salz und Pfeffer nicht aufführen, die braucht das Gericht immer.
 */
import type { SideMark } from '../types'

export const SIDE_MARKS: Record<string, SideMark[]> = {
  'weihnachtsgans': [
    { slot: 'saettigung', is: 'kloesse-fertig', parts: [{ name: 'Kartoffelklöße fertig' }], steps: [7] },
    { slot: 'gemuese', is: 'apfelrotkohl-glas', parts: [{ name: 'Apfelrotkohl' }], steps: [6] },
  ],
  'entenkeulen-rotkohl': [
    { slot: 'saettigung', is: 'kloesse-fertig', label: 'Klöße', parts: [{ name: 'Kartoffelknödel halb und halb' }], steps: [4] },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Rotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel säuerlich' }, { name: 'Rotweinessig' }, { name: 'Zucker' }, { name: 'Lorbeerblatt' }],
      steps: [3],
    },
  ],
  'rinderschmorbraten-rotwein': [
    {
      // Butter: 10 g für die Zwiebel und 10 g für die Knödelscheiben, 20 g bleiben für die Sauce
      slot: 'saettigung', is: 'serviettenknoedel',
      parts: [
        { name: 'Brötchen vom Vortag' }, { name: 'Milch' }, { name: 'Ei' }, { name: 'Petersilie' }, { name: 'Muskatnuss' },
        { name: 'Zwiebel', amount: 1 }, { name: 'Butter', amount: 20 },
      ],
      steps: [3, 4, 7],
    },
    {
      slot: 'gemuese', is: 'rotkohl-selbst', label: 'Apfelrotkohl',
      parts: [{ name: 'Rotkohl' }, { name: 'Apfel' }, { name: 'Rotweinessig' }, { name: 'Zucker' }, { name: 'Nelke' }],
      steps: [5],
    },
  ],
}
