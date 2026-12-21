import os
import sys

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
FIX = os.path.join(ROOT, "tests", "fixtures")


def read_fixture(name: str) -> str:
    with open(os.path.join(FIX, name), encoding="utf-8") as f:
        return f.read()


@pytest.fixture
def fixture():
    return read_fixture


def good_answer(**over):
    """So antwortet die KI im Erfolgsfall (vor der Nachbearbeitung)."""
    d = {
        "found": True,
        "title": "Spaghetti Carbonara",
        "servings": 2,
        "minutes": 25,
        "cuisine": "it",
        "kind": "haupt",
        "ingredients": ["200 g Spaghetti", "100 g Guanciale", "3 Eier", "50 g Pecorino Romano", "Pfeffer"],
        "steps": ["Guanciale in Streifen schneiden und auslassen.", "Eier mit Pecorino verrühren.", "Nudeln kochen und mischen."],
        "notes": "",
    }
    d.update(over)
    return d
