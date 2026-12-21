from app import web


def test_schema_recipe(fixture):
    found = web.schema_recipe(fixture("schema_recipe.html"), "https://example.com/stew")
    assert found is not None
    assert "Classic Beef Stew" in found.text
    assert "- 2 lb beef chuck, cut into cubes" in found.text
    assert "3. Add broth and simmer for 2 hours." in found.text
    assert "kcal" not in found.text
    assert found.image_url and "stew.jpg" in str(found.image_url)


def test_schema_recipe_absent(fixture):
    assert web.schema_recipe(fixture("plain_page.html"), "https://example.com/gulasch") is None


def test_page_info_strips_navigation(fixture):
    info = web.page_info(fixture("plain_page.html"))
    assert "1 kg Rindergulasch" in info.text
    assert "Impressum" not in info.text and "var x" not in info.text
    assert info.image_url == "https://example.com/gulasch.jpg"
    assert info.description == "Das Gulasch meiner Oma"
