import json

import httpx
import pytest

from app.llm import RECIPE_SCHEMA, Ollama, OllamaError, pick_model
from tests.conftest import good_answer


def test_pick_model():
    installed = {"models": [{"name": "gpt-oss:20b"}, {"name": "qwen3:8b"}, {"name": "gemma4:26b"}, {"name": "qwen3-vl:8b"}]}
    assert pick_model(installed, "gemma4:26b") == "gemma4:26b"
    assert pick_model(installed, "gibtsnicht:1b") == "qwen3:8b"
    assert pick_model({"models": [{"name": "llama3:8b"}, {"name": "gemma3:4b"}]}, "gemma4:26b") == "gemma3:4b"
    assert pick_model({"models": [{"name": "llama3:8b"}]}, "gemma4:26b") == "llama3:8b"
    assert pick_model({"models": [{"name": "mistral:latest"}]}, "mistral") == "mistral:latest"
    with pytest.raises(OllamaError):
        pick_model({"models": []})


def test_extract_sends_schema_and_low_temperature():
    seen = {}

    def handler(req: httpx.Request) -> httpx.Response:
        if req.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": "qwen3:8b"}, {"name": "gemma4:26b"}]})
        body = json.loads(req.content)
        seen.update(body)
        return httpx.Response(200, json={"message": {"role": "assistant", "content": json.dumps(good_answer())}})

    llm = Ollama("http://ki:11434", "gemma4:26b", client=httpx.Client(transport=httpx.MockTransport(handler)))
    out = llm.extract("x" * 50000, "https://insta")
    assert out["title"] == "Spaghetti Carbonara"
    assert seen["model"] == "gemma4:26b"
    assert seen["think"] is False and seen["keep_alive"] == "10m"
    assert seen["options"]["num_ctx"] == 16384
    assert seen["format"] == RECIPE_SCHEMA
    assert seen["options"]["temperature"] <= 0.2
    assert seen["stream"] is False
    assert len(seen["messages"][1]["content"]) < 31000


def test_extract_unreachable():
    def handler(req):
        raise httpx.ConnectError("weg")

    llm = Ollama("http://ki:11434", model="gemma", client=httpx.Client(transport=httpx.MockTransport(handler)))
    with pytest.raises(OllamaError, match="nicht erreichbar"):
        llm.extract("Rezept", "")


def test_extract_garbage():
    def handler(req):
        return httpx.Response(200, json={"message": {"content": "kein json"}})

    llm = Ollama("http://ki:11434", model="gemma", client=httpx.Client(transport=httpx.MockTransport(handler)))
    with pytest.raises(OllamaError):
        llm.extract("Rezept", "")
