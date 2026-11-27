from fastapi.testclient import TestClient

from app.main import app


def test_development_origin_can_preflight_create_conversation():
    client = TestClient(app)
    response = client.options(
        "/api/v1/conversations",
        headers={
            "Origin": "http://127.0.0.1:5500",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-dev-participant-id",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == (
        "http://127.0.0.1:5500"
    )
    assert "POST" in response.headers["access-control-allow-methods"]
    assert "X-Dev-Participant-Id" in response.headers[
        "access-control-allow-headers"
    ]
    assert "access-control-allow-credentials" not in response.headers
