import pytest

from app.normalize import convert_line, fahrenheit_to_celsius, normalize_recipe, tidy_ingredient
from tests.conftest import good_answer


@pytest.mark.parametrize("line,expected", [
    ("2 cups beef broth", "480 ml beef broth"),
    ("1/2 cup milk", "120 ml milk"),
    ("1 1/2 cups water", "360 ml water"),
    ("2 lb beef chuck", "900 g beef chuck"),
    ("3 lbs potatoes", "1,35 kg potatoes"),
    ("8 oz cheddar", "225 g cheddar"),
    ("2 tablespoons olive oil", "2 EL olive oil"),
    ("1 tsp salt", "1 TL salt"),
    ("½ TL Zimt", "0,5 TL Zimt"),
    ("2 Esslöffel Öl", "2 EL Öl"),
    ("1 Tasse Reis", "240 ml Reis"),
    ("3 Stück Eier", "3 Stk Eier"),
    ("500 g Hackfleisch", "500 g Hackfleisch"),
    ("1 cup of flour", "240 ml flour"),
    ("- 2 Zwiebeln", "2 Zwiebeln"),
    ("Salz", "Salz"),
])
def test_convert_line(line, expected):
    assert convert_line(line) == expected


def test_tidy_ingredient_moves_details_into_brackets():
    assert tidy_ingredient("1 Zwiebel, fein gewürfelt") == "1 Zwiebel (fein gewürfelt)"
    assert tidy_ingredient("0,5 TL Salz") == "0,5 TL Salz"
    assert "," not in tidy_ingredient("Salz, Pfeffer").replace("0,", "")


def test_fahrenheit():
    assert fahrenheit_to_celsius("Ofen auf 350°F vorheizen") == "Ofen auf 175 °C vorheizen"
    assert fahrenheit_to_celsius("bei 400 F backen") == "bei 205 °C backen"


def test_normalize_fixed_shape():
    r = normalize_recipe(good_answer(cuisine="Italian", kind="Hauptgericht", notes="Pro Portion 600 kcal"),
                         source_url="https://x.de", source_kind="instagram", image=None)
    assert set(r) == {"title", "servings", "minutes", "cuisine", "kind", "ingredients", "steps",
                      "source_url", "source_kind", "image"}
    assert r["cuisine"] == "other" and r["kind"] == "haupt"
    assert r["source_kind"] == "instagram"


def test_normalize_drops_nutrition_and_numbers_in_steps():
    r = normalize_recipe(good_answer(
        ingredients=["200 g Spaghetti", "3 Eier", "Kalorien: 600 kcal"],
        steps=["1. Nudeln kochen.", "Schritt 2: Mischen.", "Nährwerte: 30 g Protein"],
        servings="4", minutes=None, kind="Frühstück", notes="Im Kühlschrank 2 Tage haltbar."),
        source_url=None, source_kind="text", image=None)
    assert r["ingredients"] == ["200 g Spaghetti", "3 Eier"]
    assert r["steps"] == ["Nudeln kochen.", "Mischen."]
    assert r["servings"] == 4 and r["minutes"] is None
    assert r["kind"] == "fruehstueck"
    assert r["notes"] == "Im Kühlschrank 2 Tage haltbar."


@pytest.mark.parametrize("bad", [
    {"found": False},
    {"title": ""},
    {"ingredients": ["Salz"]},
    {"steps": []},
])
def test_normalize_rejects_non_recipes(bad):
    with pytest.raises(ValueError):
        normalize_recipe(good_answer(**bad), source_url=None, source_kind="text", image=None)
