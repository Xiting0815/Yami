import pytest

from app import pipeline, video, web
from tests.conftest import good_answer


class Fake:
    """Ersetzt Netz, KI und Whisper; merkt sich, was aufgerufen wurde."""

    def __init__(self, html=None, video_text=None, video_error=None, spoken="", answer=None):
        self.html = html
        self.video_text = video_text
        self.video_error = video_error
        self.spoken = spoken
        self.answer = answer or good_answer()
        self.calls = []
        self.steps = []
        self.llm_input = None

    def deps(self):
        return pipeline.Deps(
            extract=self.extract, fetch_html=self.fetch_html, read_video=self.read_video,
            download_audio=self.download_audio, transcribe=self.transcribe, fetch_image=self.fetch_image,
        )

    def extract(self, text, hint):
        self.calls.append("ki")
        self.llm_input = text
        self.llm_inputs = getattr(self, "llm_inputs", []) + [text]
        if isinstance(self.answer, list):
            return self.answer.pop(0) if len(self.answer) > 1 else self.answer[0]
        return self.answer

    def fetch_html(self, url):
        self.calls.append("seite")
        if self.html is None:
            raise web.FetchError("Die Seite ließ sich nicht laden.")
        return self.html, url

    def read_video(self, url):
        self.calls.append("video-text")
        if self.video_error:
            raise video.VideoError(self.video_error)
        return self.video_text

    def download_audio(self, url, work):
        self.calls.append("ton")
        return work + "/ton.wav"

    def transcribe(self, wav):
        self.calls.append("whisper")
        return self.spoken

    def fetch_image(self, url):
        return "data:image/jpeg;base64,AAA" if url else None

    def run(self, url=None, text=None):
        return pipeline.run(url, text, self.deps(), self.steps.append)


def vt(description="", subtitles="", thumb="https://cdn/thumb.jpg"):
    return video.VideoText(title="Reel", description=description, subtitles=subtitles, thumbnail=thumb, duration=40)


def test_web_with_schema_org(fixture):
    f = Fake(html=fixture("schema_recipe.html"))
    r = f.run(url="https://example.com/stew")
    assert f.steps == ["Seite lesen", "Rezept ordnen"]
    assert "beef chuck" in f.llm_input
    assert r["source_kind"] == "web" and r["source_url"] == "https://example.com/stew"
    assert r["image"].startswith("data:image/jpeg")


def test_web_without_schema_uses_page_text(fixture):
    f = Fake(html=fixture("plain_page.html"))
    f.run(url="https://oma.de/gulasch")
    assert "1 kg Rindergulasch" in f.llm_input and "Impressum" not in f.llm_input


def test_web_without_recipe(fixture):
    f = Fake(html=fixture("no_recipe_page.html"))
    with pytest.raises(pipeline.ImportFailed, match="Kein Rezept"):
        f.run(url="https://x.de/ueber-uns")
    assert "ki" not in f.calls


def test_shared_caption_goes_straight_to_ki(fixture):
    f = Fake()
    r = f.run(text=fixture("instagram_caption.txt"))
    assert f.calls == ["ki"]
    assert f.steps == ["Rezept ordnen"]
    assert r["source_kind"] == "text" and r["source_url"] is None


def test_shared_text_with_link_and_caption(fixture):
    f = Fake(video_text=vt())
    r = f.run(text=fixture("instagram_caption.txt") + "\nhttps://www.instagram.com/reel/abc/")
    assert r["source_kind"] == "instagram"
    assert r["source_url"] == "https://www.instagram.com/reel/abc/"
    assert "ton" not in f.calls and r["image"]


def test_video_description_with_recipe(fixture):
    f = Fake(video_text=vt(description=fixture("tiktok_description.txt")))
    r = f.run(url="https://www.tiktok.com/@koch/video/1")
    assert f.steps == ["Text unter dem Video lesen", "Rezept ordnen"]
    assert "ton" not in f.calls
    assert r["source_kind"] == "tiktok"


def test_video_without_text_listens(fixture):
    f = Fake(video_text=vt(description=fixture("tiktok_no_recipe.txt")),
             spoken="Ihr braucht 500 Gramm Hackfleisch, zwei Zwiebeln und einen Esslöffel Senf ...")
    f.run(url="https://www.tiktok.com/@koch/video/2")
    assert f.steps == ["Text unter dem Video lesen", "Ton anhören", "Rezept ordnen"]
    assert "500 Gramm Hackfleisch" in f.llm_input


def test_video_private():
    f = Fake(video_error="Das Video ist privat oder nur mit Anmeldung sichtbar.")
    with pytest.raises(pipeline.ImportFailed, match="privat"):
        f.run(url="https://www.instagram.com/reel/geheim/")


def test_instagram_falls_back_to_page_caption(fixture):
    caption = fixture("instagram_caption.txt").replace('"', "")
    html = f'<html><head><meta property="og:description" content="{caption}"><meta property="og:image" content="https://cdn/i.jpg"></head></html>'
    f = Fake(html=html, video_error="Das Video ließ sich nicht abrufen.")
    r = f.run(url="https://www.instagram.com/reel/abc/")
    assert "Guanciale" in f.llm_input and r["image"]


def test_ki_finds_nothing():
    f = Fake(answer={"found": False, "title": "", "ingredients": [], "steps": []})
    with pytest.raises(pipeline.ImportFailed, match="Kein Rezept"):
        f.run(text="Hallo, wie geht es dir? Morgen 3 Uhr Treffen, 2 Leute.")


def test_nothing_given():
    with pytest.raises(pipeline.ImportFailed):
        Fake().run()


def no_steps():
    a = good_answer()
    a["steps"] = []
    return a


ZUTATEN_ONLY = "Ramen\nZutaten für 1-2 Personen\n250g Ramen\n5 Knoblauchzehen\n1 EL Miso Paste\n700ml Hühnerbrühe\n300ml Kokosmilch\n400g Rindshackfleisch"


def test_caption_without_steps_listens_to_video():
    f = Fake(video_text=vt(description=ZUTATEN_ONLY), spoken="Zuerst das Hack scharf anbraten, dann die Brühe dazugeben.",
             answer=[no_steps(), good_answer()])
    r = f.run(url="https://www.instagram.com/reel/ramen/")
    assert f.calls == ["video-text", "ki", "ton", "whisper", "ki"]
    assert "Hack scharf anbraten" in f.llm_inputs[-1] and "250g Ramen" in f.llm_inputs[-1]
    assert r["steps"] == good_answer()["steps"]


def test_ingredients_only_when_video_has_no_steps():
    f = Fake(video_text=vt(description=ZUTATEN_ONLY), spoken="", answer=no_steps())
    r = f.run(url="https://www.instagram.com/reel/ramen/")
    assert len(r["ingredients"]) >= 2
    assert r["steps"] == [pipeline.HINWEIS_VIDEO]


def test_shared_caption_without_steps_listens_too():
    f = Fake(video_text=vt(), spoken="Hack anbraten, Brühe dazu.", answer=[no_steps(), good_answer()])
    f.run(text=ZUTATEN_ONLY + "\nhttps://www.instagram.com/reel/ramen/")
    assert "ton" in f.calls and "Hack anbraten" in f.llm_inputs[-1]


def test_audio_fails_but_caption_has_ingredients():
    f = Fake(video_text=vt(description=ZUTATEN_ONLY), answer=no_steps())
    f.download_audio = lambda url, work: (_ for _ in ()).throw(video.VideoError("Das Video ließ sich nicht abrufen."))
    r = f.run(url="https://www.instagram.com/reel/ramen/")
    assert r["steps"] == [pipeline.HINWEIS_VIDEO]


def test_text_without_steps_still_fails():
    f = Fake(answer=no_steps())
    with pytest.raises(pipeline.ImportFailed, match="Kein Rezept"):
        f.run(text=ZUTATEN_ONLY)
