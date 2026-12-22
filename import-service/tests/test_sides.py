"""Beilagen: Die KI nennt Zeilen im Wortlaut, normalize macht daraus 0-basierte Verweise."""
import pytest

from app import pipeline
from app.llm import RECIPE_SCHEMA, SYSTEM_PROMPT
from app.normalize import SIDE_SLOTS, normalize_recipe
from tests.conftest import good_answer
from tests.test_pipeline import ZUTATEN_ONLY, Fake, vt

ING = ["1 kg Schweinebraten", "2 Zwiebeln", "800 g Kartoffeln (mehlig)", "1 Ei", "500 g Rotkohl", "1 Apfel"]
STEPS = ["Braten anbraten und 2 Stunden schmoren.", "Kartoffeln kochen, stampfen und mit Ei zu Klößen formen.",
         "Klöße 15 Minuten ziehen lassen.", "Rotkohl mit Apfel dünsten.", "Alles anrichten."]
KLOESSE = {"title": "Klöße", "slot": "saettigung", "ingredients": ["800 g Kartoffeln (mehlig)", "1 Ei"],
           "steps": ["Kartoffeln kochen, stampfen", "Klöße 15 Minuten"]}
ROTKOHL = {"title": "Rotkohl", "slot": "gemuese", "ingredients": ["500 g Rotkohl", "1 Apfel"],
           "steps": ["Rotkohl mit Apfel"]}
KLOESSE_OUT = {"title": "Klöße", "slot": "saettigung", "ingredients": [2, 3], "steps": [1, 2]}
ROTKOHL_OUT = {"title": "Rotkohl", "slot": "gemuese", "ingredients": [4, 5], "steps": [3]}


def norm(sides, ingredients=ING, steps=STEPS):
    return normalize_recipe(good_answer(ingredients=ingredients, steps=steps, sides=sides),
                            source_url=None, source_kind="text", image=None)


def test_valid_sides_become_indexes():
    assert norm([KLOESSE, ROTKOHL])["sides"] == [KLOESSE_OUT, ROTKOHL_OUT]


def test_without_sides_unchanged():
    base = normalize_recipe(good_answer(ingredients=ING, steps=STEPS), source_url=None, source_kind="text", image=None)
    assert "sides" not in base
    for empty in ([], None, "Klöße", {}, [None, "x", 3]):
        assert norm(empty) == base


def test_filtered_lines_shift_indexes():
    r = norm([KLOESSE, ROTKOHL],
             ingredients=["Kalorien: 600 kcal", "  ", *ING[:3], None, "30 g Protein", *ING[3:]],
             steps=["Nährwerte: 600 kcal", *STEPS[:2], "", *STEPS[2:]])
    assert r["ingredients"] == ING and r["steps"] == STEPS
    assert r["sides"] == [KLOESSE_OUT, ROTKOHL_OUT]


def test_reference_to_filtered_line_is_ignored():
    side = {**KLOESSE, "ingredients": [*KLOESSE["ingredients"], "30 g Protein"]}
    assert norm([side], ingredients=["30 g Protein", *ING])["sides"] == [KLOESSE_OUT]
    assert "sides" not in norm([{**KLOESSE, "ingredients": ["30 g Protein"]}], ingredients=["30 g Protein", *ING])


def test_references_survive_rewritten_lines():
    r = norm([{"title": "Reis", "slot": "saettigung", "ingredients": ["2 cups Reis, gewaschen"],
               "steps": ["2. Reis bei 350°F garen"]}],
             ingredients=["500 g Hähnchen", "2 cups Reis, gewaschen"],
             steps=["1. Hähnchen braten.", "2. Reis bei 350°F garen."])
    assert r["ingredients"][1] == "480 ml Reis / gewaschen"
    assert r["sides"] == [{"title": "Reis", "slot": "saettigung", "ingredients": [1], "steps": [1]}]


def test_name_without_amount_is_enough_if_unique():
    assert norm([{**KLOESSE, "ingredients": ["Kartoffeln", "Ei"]}])["sides"] == [KLOESSE_OUT]
    # „Butter“ passt auf zwei Zeilen → unklar → keine Beilage
    ing = [*ING, "50 g Butter", "1 EL Butter"]
    assert "sides" not in norm([{**KLOESSE, "ingredients": ["Kartoffeln", "Butter"]}], ingredients=ing)


def test_identical_lines_are_shared_out():
    ing = ["1 kg Schweinebraten", "1 TL Salz", "800 g Kartoffeln", "1 TL Salz", "500 g Rotkohl", "1 TL Salz"]
    r = norm([{**KLOESSE, "ingredients": ["800 g Kartoffeln", "1 TL Salz"]},
              {**ROTKOHL, "ingredients": ["500 g Rotkohl", "1 TL Salz"]}], ingredients=ing)
    a, b = (set(s["ingredients"]) for s in r["sides"])
    assert len(a) == len(b) == 2 and not a & b


@pytest.mark.parametrize("over", [
    {"title": " "}, {"title": None}, {"slot": "dessert"}, {"slot": None},
    {"ingredients": []}, {"ingredients": None}, {"ingredients": ["300 g Reis"]},
    {"ingredients": ["800 g Kartoffeln (mehlig)", "300 g Reis"]}, {"ingredients": [2, 3]}, {"ingredients": [99]},
    {"ingredients": ING}, {"steps": STEPS}, {"steps": [1]}, {"steps": "Klöße"},
])
def test_invalid_side_is_dropped_alone(over):
    r = norm([{**KLOESSE, **over}, ROTKOHL])
    assert r["sides"] == [ROTKOHL_OUT]
    assert r["ingredients"] == ING and r["steps"] == STEPS


def test_line_in_both_sides_drops_both():
    assert "sides" not in norm([KLOESSE, {**ROTKOHL, "ingredients": ["500 g Rotkohl", "1 Ei"]}])
    assert "sides" not in norm([KLOESSE, {**ROTKOHL, "steps": ["Klöße 15 Minuten"]}])


def test_both_sides_together_must_leave_a_main_dish():
    assert "sides" not in norm([KLOESSE, ROTKOHL], ingredients=ING[2:])
    assert "sides" not in norm([KLOESSE, ROTKOHL], steps=STEPS[1:4])


def test_one_side_per_slot_first_valid_wins():
    reis = {"title": "Reis", "slot": "saettigung", "ingredients": ["1 Apfel"], "steps": []}
    assert norm([KLOESSE, reis])["sides"] == [KLOESSE_OUT]
    assert norm([{**reis, "ingredients": []}, KLOESSE])["sides"] == [KLOESSE_OUT]


def test_side_without_own_or_with_unknown_step_stays():
    for steps in ([], None, ["Klöße aus der Packung nehmen"], ["Klöße"]):
        assert norm([{**KLOESSE, "steps": steps}])["sides"] == [{**KLOESSE_OUT, "steps": []}]


def test_step_start_matching_two_steps_is_left_out():
    steps = ["Braten schmoren.", "Die Kartoffeln schälen.", "Die Kartoffeln kochen."]
    r = norm([{**KLOESSE, "steps": ["Die Kartoffeln", "Die Kartoffeln kochen …"]}], steps=steps)
    assert r["sides"][0]["steps"] == [2]


def test_schema_and_prompt():
    names = list(RECIPE_SCHEMA["properties"])
    assert names.index("sides") > names.index("steps")  # erst die Zeilen, dann die Zuordnung
    sides = RECIPE_SCHEMA["properties"]["sides"]
    assert sides["maxItems"] == 2
    assert sides["items"]["properties"]["slot"]["enum"] == list(SIDE_SLOTS)
    for word in ("sides", "Eintopf", "Auflauf", "Zweifel"):
        assert word in SYSTEM_PROMPT


def test_ingredients_only_video_keeps_side_without_steps():
    answer = good_answer(ingredients=ING, steps=[], sides=[{**KLOESSE, "steps": ["Kartoffeln kochen"]}])
    r = Fake(video_text=vt(description=ZUTATEN_ONLY), answer=answer).run(url="https://www.instagram.com/reel/x/")
    assert r["steps"] == [pipeline.HINWEIS_VIDEO]
    assert r["sides"] == [{**KLOESSE_OUT, "steps": []}]


def test_structured_page_needs_no_extra_call(fixture):
    f = Fake(html=fixture("schema_recipe.html"))
    r = f.run(url="https://example.com/stew")
    assert f.calls.count("ki") == 1 and "sides" not in r
