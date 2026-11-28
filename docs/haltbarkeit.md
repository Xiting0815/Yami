# Haltbarkeit frischer Produkte (Kühlschrank)

Felder in `src/data/products.ts` und `prod(...)` in `src/data/extra/**`, `recipes-es*.ts`: `shelf` = Tage ab Kauf ungeöffnet, `opened` = Tage nach Anbruch.
Die Werte sind **konservativ und ab Kauf** gedacht: abgepackte Supermarktware (Kaufland, Schutzatmosphäre), Verbrauchsdatum/MHD steht meist 4–7 Tage in der Zukunft; wir rechnen eher am unteren Ende. Hackfleisch bleibt bewusst kurz (Verbrauchsdatum).

| Gruppe | shelf / opened (alt → neu) |
|---|---|
| Hackfleisch (Rind, Schwein, gemischt) | 3/1 → 2/1 |
| Rindergulasch, Rouladen, Braten, Steaks, Roastbeef, Tafelspitz | 2–3/1 → 5/2 |
| Rind: Suppenfleisch, Beinscheibe, Filet, Bäckchen, Ochsenschwanz, Knochen | 2–3/1 → 4/2 |
| Schwein (Bauch, Kotelett, Nacken, Filet, Schulter, Haxe, Rippchen) | 3/1–2 → 5/2 |
| Schweingulasch, Schnitzel, dünner Bauch, Bäckchen | 2–3/1 → 4/2 |
| Kalb (Braten, Brust, Hüfte / Haxe, Kotelett, Schnitzel, Bäckchen) | 2–3/1 → 5/2 bzw. 4/2 |
| Lamm (Schulter, Keule, Haxe) | 3/1–2 → 5/2 |
| Hähnchen, Pute | 2–3/1 → 4/1 |
| Ente, Gänsekeule | 3–4/1 → 5/2 |
| Leber | 1/1 → 2/1 |
| Frischer Fisch (Filets, Dorade, Scholle, Muscheln) | unverändert 1–2/1 |
| Nordseekrabben / Matjes | 3/2 → 4/2 / 7/2 → 14/3 |
| Kochschinken | 14/4 → 12/3 |
| Bacon / Speckwürfel / Parmaschinken / Mettenden / Fleischwurst | 14–30 → 21–28 (opened 4–5) |
| Bratwurst roh / Leberkäse / Blut- und Pinkelwurst / Kasseler | 4–7 → 6 / 6 / 14 / 10 |
| Mortadella | 21/4 → 14/4 |
| Camembert, Quark, Joghurt, Mozzarella, Butter, Emmentaler, Cheddar | 14–30 → 21–42 (opened 3–10) |
| Tofu, Tzatziki, Burrata, frische Hefe | Anbruch 2–3 Tage bzw. Hefe 21 |
| Salat, Spinat, Rucola, Champignons, Zuckerschoten, Bohnen | +1 Tag (4–5) |
| Paprika, Tomaten, Radieschen, Rote Bete gekocht, Spargel | 7–10, 7, 7, 21, 4 |
| Maiskolben | 30 → 7 (30 war unrealistisch für frisch) |

Unverändert gelassen (bereits plausibel): Milch 10/4, Sahne/Schmand/Crème fraîche 21/4, Eier 21, Hartkäse, Salami, Chorizo, Serrano, frische Pasta (21), Kartoffeln/Zwiebeln/Möhren, Äpfel/Zitronen.

## Quellen
- Verbraucherzentrale: [Fleisch: Haltbarkeit und Lagerung](https://www.verbraucherzentrale.de/wissen/lebensmittel/auswaehlen-zubereiten-aufbewahren/fleisch-haltbarkeit-und-lagerung-58928) – Hackfleisch am Tag des Einkaufs verarbeiten, Verbrauchsdatum nicht überschreiten; max. 7 °C, Hack/Geflügel 4 °C.
- BZfE-Richtwerte (zitiert nach echo24): rohes Rind/Kalb 3–4 Tage, Schwein 2–3 Tage ab Frische beim Kauf; abgepackt in Schutzatmosphäre mit Verbrauchsdatum deutlich länger.
- BfR: [Korrektes Kühlen im Privathaushalt](https://www.bfr.bund.de/fragen-und-antworten/thema/korrektes-kuehlen-von-lebensmitteln-im-privathaushalt/) – Kühlschrank ≤ 7 °C (besser < 5 °C), Herstellerangabe maßgeblich, Fisch ins kälteste Fach.
- BMLUK (AT): [Lagerung von Lebensmitteln](https://www.bmluk.gv.at/themen/abfall-und-kreislaufwirtschaft/abfallvermeidung/lebensmittel/tipps/lebensmittel.html) – frischer Aufschnitt von der Theke 3–4 Tage.
- Eigene Erfahrung/Nutzer-Feedback: Verpackungsdaten bei Kaufland (Gulasch, Rouladen 4–7 Tage).

Hinweis: Richtwerte, keine Garantie – im Zweifel gilt das Datum auf der Packung und Sinnesprüfung.
