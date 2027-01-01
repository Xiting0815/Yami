// Zeitangaben für den Timer im Kochmodus und „da/fehlt“ an den Zutaten.
import { clockText, stepMinutes } from '../src/stepTimer'
import { haveIngredient } from '../src/haveIngredient'

let fails = 0
const eq = (a: unknown, b: unknown, m: string) => {
  const good = JSON.stringify(a) === JSON.stringify(b)
  console.log(`${good ? '✓' : '✗'} ${m}${good ? '' : ` – ${JSON.stringify(a)} statt ${JSON.stringify(b)}`}`)
  if (!good) fails++
}
eq(stepMinutes('Aufkochen, dann 25 Minuten köcheln lassen.'), [25], '25 Minuten')
eq(stepMinutes('25–30 Min. backen, 5 Min. ruhen'), [25, 5], 'Spanne: kürzere Zeit, zweite Angabe dazu')
eq(stepMinutes('1,5 Stunden schmoren'), [90], 'Stunden')
eq(stepMinutes('Bei 180 °C backen, 200 g Mehl'), [], 'keine Zeit')
eq(clockText(18 * 60000 + 42000), '18:42', 'Uhr')
eq(clockText(65 * 60000), '1:05:00', 'Uhr mit Stunden')
const lot = (name: string, amount: number, unit: string) => ({ id: name, name, amount, unit, expires: '2030-01-01' })
const pantry = [lot('Sahne', 200, 'ml'), lot('Ei', 2, 'Stk')]
eq(haveIngredient('Sahne', 100, 'ml', pantry), 'da', 'genug da')
eq(haveIngredient('Ei', 4, 'Stk', pantry), 'teils', 'zu wenig da')
eq(haveIngredient('Schmand', 200, 'g', pantry), 'fehlt', 'nicht da')
eq(haveIngredient('Muskatnuss', null, '', pantry, { Muskatnuss: 'alle' }), 'fehlt', 'Gewürz ist alle')
eq(haveIngredient('Muskatnuss', null, '', pantry), undefined, 'Gewürz nicht geführt: keine Aussage')
if (fails) process.exit(1)
