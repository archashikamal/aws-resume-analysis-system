from fastapi.testclient import TestClient

from app.main import app


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_cors_allows_vite_dev_server(client):
    r = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_unknown_route_uses_error_envelope(client):
    r = client.get("/nope")
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"


def test_unhandled_exception_returns_500_envelope(mock_analyzer, analysis_payload):
    mock_analyzer.error = RuntimeError("boom")
    with TestClient(app, raise_server_exceptions=False) as c:
        r = c.post("/api/analyses", json=analysis_payload)
    assert r.status_code == 500
    assert r.json()["error"]["code"] == "internal_error"
    assert "boom" not in r.text  # internals are not leaked
