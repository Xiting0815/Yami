from app import detect


def test_source_kind():
    assert detect.source_kind("https://www.instagram.com/reel/abc/") == "instagram"
    assert detect.source_kind("https://vm.tiktok.com/ZM123/") == "tiktok"
    assert detect.source_kind("https://youtu.be/xyz") == "youtube"
    assert detect.source_kind("https://www.youtube.com/shorts/xyz") == "youtube"
    assert detect.source_kind("https://www.chefkoch.de/rezepte/1") == "web"
    assert detect.source_kind(None) == "text"


def test_find_url_in_shared_text():
    assert detect.find_url("Schau mal: https://www.instagram.com/reel/abc/?igsh=1, lecker") == "https://www.instagram.com/reel/abc/?igsh=1"
    assert detect.find_url("kein Link") is None
    assert detect.strip_urls("Gulasch https://x.de/a").strip() == "Gulasch"


def test_recipe_detection(fixture):
    assert detect.looks_like_recipe(fixture("instagram_caption.txt"))
    assert detect.looks_like_recipe(fixture("tiktok_description.txt"))
    assert not detect.looks_like_recipe(fixture("tiktok_no_recipe.txt"))
    assert not detect.looks_like_recipe("Heute gab es 2 Mal Kuchen, 3 Freunde waren da. #food")

