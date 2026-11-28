"""Drive the app through the Lambda entry point with API Gateway HTTP API (v2) events,
exactly as AWS would, including a base64-encoded multipart PDF upload."""

import base64
import json
from types import SimpleNamespace

from app.lambda_handler import handler
from tests.conftest import JOB_DESCRIPTION, RESUME_TEXT
from tests.helpers import text_pdf

CONTEXT = SimpleNamespace(function_name="resumelens-test", aws_request_id="req-1")


def event(
    method: str,
    path: str,
    *,
    headers=None,
    body: bytes | str | None = None,
    query: str = "",
):
    is_binary = isinstance(body, bytes)
    return {
        "version": "2.0",
        "routeKey": "$default",
        "rawPath": path,
        "rawQueryString": query,
        "headers": {k.lower(): v for k, v in (headers or {}).items()},
        "requestContext": {
            "accountId": "123456789012",
            "apiId": "abc123",
            "domainName": "abc123.execute-api.us-east-1.amazonaws.com",
            "domainPrefix": "abc123",
            "http": {
                "method": method,
                "path": path,
                "protocol": "HTTP/1.1",
                "sourceIp": "203.0.113.9",
                "userAgent": "pytest",
            },
            "requestId": "req-1",
            "routeKey": "$default",
            "stage": "$default",
            "time": "23/Nov/2026:10:00:00 +0000",
            "timeEpoch": 1795428000000,
        },
        # API Gateway base64-encodes binary bodies
        "body": base64.b64encode(body).decode() if is_binary else body,
        "isBase64Encoded": is_binary,
    }


def call(ev) -> dict:
    return handler(ev, CONTEXT)


def multipart(filename: str, content: bytes, content_type: str = "application/pdf"):
    boundary = "----resumelens-test-boundary"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
        f"Content-Type: {content_type}\r\n\r\n"
    ).encode() + content + f"\r\n--{boundary}--\r\n".encode()
    return body, {"content-type": f"multipart/form-data; boundary={boundary}"}


def test_health_through_lambda():
    res = call(event("GET", "/health"))
    assert res["statusCode"] == 200
    assert json.loads(res["body"]) == {"status": "ok"}


def test_cors_preflight_through_lambda():
    res = call(
        event(
            "OPTIONS",
            "/api/analyses",
            headers={
                "origin": "http://localhost:5173",
                "access-control-request-method": "POST",
                "access-control-request-headers": "content-type",
            },
        )
    )
    assert res["statusCode"] == 200
    assert res["headers"]["access-control-allow-origin"] == "http://localhost:5173"


def test_unknown_route_keeps_error_envelope():
    res = call(event("GET", "/nope"))
    assert res["statusCode"] == 404
    assert json.loads(res["body"])["error"]["code"] == "not_found"


def test_full_flow_through_lambda(mock_analyzer):
    # 1. upload: binary multipart body, base64-encoded by "API Gateway"
    body, headers = multipart("cv.pdf", text_pdf(RESUME_TEXT))
    res = call(event("POST", "/api/resumes", headers=headers, body=body))
    assert res["statusCode"] == 201, res["body"]
    resume_id = json.loads(res["body"])["id"]

    # 2. analyze: JSON body
    payload = json.dumps(
        {
            "resume_id": resume_id,
            "job_title": "Python Developer",
            "job_description": JOB_DESCRIPTION,
        }
    )
    json_headers = {"content-type": "application/json"}
    res = call(event("POST", "/api/analyses", headers=json_headers, body=payload))
    assert res["statusCode"] == 201, res["body"]
    created = json.loads(res["body"])
    assert created["result"]["match_percentage"] == 57.1

    # 3. read it back, and see it in the history list (with a query string)
    res = call(event("GET", f"/api/analyses/{created['id']}"))
    assert res["statusCode"] == 200
    assert json.loads(res["body"])["resume_filename"] == "cv.pdf"

    res = call(event("GET", "/api/analyses", query="limit=5&offset=0"))
    assert [r["id"] for r in json.loads(res["body"])] == [created["id"]]


def test_scanned_pdf_error_through_lambda():
    from tests.helpers import blank_pdf

    body, headers = multipart("scan.pdf", blank_pdf())
    res = call(event("POST", "/api/resumes", headers=headers, body=body))
    assert res["statusCode"] == 422
    assert "text-based" in json.loads(res["body"])["error"]["message"]
