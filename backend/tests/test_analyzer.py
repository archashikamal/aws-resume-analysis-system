"""The Bedrock analyzer, driven by a fake Converse client (no AWS, no cost)."""

import json

import pytest
from botocore.exceptions import ClientError

from app.core.config import get_settings
from app.schemas import AnalysisLLMOutput
from app.services import analyzer
from app.services.analyzer import AnalyzerError, analyze

GOOD = json.dumps(analyzer.EXAMPLE_OUTPUT)  # valid by construction (checked below)
RESUME = "Python developer. Built services with Docker."
JD = "We need Python and Kubernetes experience for this backend role."


class FakeBedrock:
    """Replies are strings, or (text, stopReason) tuples, or exceptions to raise."""

    def __init__(self, *replies):
        self.replies = list(replies)
        self.calls: list[dict] = []

    def converse(self, **kwargs):
        self.calls.append(kwargs)
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        text, stop = reply if isinstance(reply, tuple) else (reply, "end_turn")
        return {"output": {"message": {"content": [{"text": text}]}}, "stopReason": stop}


@pytest.fixture
def bedrock(monkeypatch):
    """Call the returned function with replies to install a fake client and get it back."""
    settings = get_settings()
    monkeypatch.setattr(settings, "mock_ai", False)
    monkeypatch.setattr(settings, "bedrock_model_id", "amazon.nova-lite-v1:0")

    def install(*replies):
        fake = FakeBedrock(*replies)
        monkeypatch.setattr(analyzer, "_get_client", lambda: fake)
        return fake

    return install


def client_error(code: str, message: str) -> ClientError:
    return ClientError({"Error": {"Code": code, "Message": message}}, "Converse")


# --- the request we send ---


def test_example_in_the_prompt_is_valid_and_actually_sent(bedrock):
    # the example can't drift from the schema
    AnalysisLLMOutput.model_validate(analyzer.EXAMPLE_OUTPUT)
    fake = bedrock(GOOD)
    analyze(RESUME, JD, "Backend Engineer")
    system = fake.calls[0]["system"][0]["text"]
    assert json.dumps(analyzer.EXAMPLE_OUTPUT) in system
    assert "Example of the exact shape" in system
    assert '"missing_skills"' in system  # the schema is there too


def test_uses_nova_lite_settings(bedrock):
    fake = bedrock(GOOD)
    analyze(RESUME, JD)
    call = fake.calls[0]
    assert call["modelId"] == "amazon.nova-lite-v1:0"
    assert call["inferenceConfig"] == {"maxTokens": 2000, "temperature": 0.2}


def test_prompt_budgets_the_reply_to_fit_in_the_token_limit():
    system = analyzer.SYSTEM_PROMPT
    assert "at most 4 short points" in system and "at most 5" in system
    assert "1,500 tokens" in system


# --- reading the reply ---


@pytest.mark.parametrize(
    "reply",
    [
        GOOD,
        f"```json\n{GOOD}\n```",
        f"```JSON\n{GOOD}\n```",
        f"```\n{GOOD}\n```",
        f"Here you go:\n```json\n{GOOD}\n```\nHope that helps!",
        f"```json\n{GOOD}",  # fence opened, never closed
        f"Sure. {GOOD} Done.",
    ],
    ids=[
        "plain",
        "json-fence",
        "JSON-fence",
        "bare-fence",
        "chatter-around-fence",
        "unclosed",
        "prose",
    ],
)
def test_parses_however_the_model_wraps_the_json(bedrock, reply):
    fake = bedrock(reply)
    result = analyze(RESUME, JD)
    assert len(fake.calls) == 1  # no retry needed
    assert result.match_percentage == 50.0  # 1 of 2 required, computed here not by the model
    assert result.missing_skills[0].skill == "Kubernetes"


# --- retry ---


def test_retries_once_on_malformed_json(bedrock):
    fake = bedrock("this is not json", GOOD)
    analyze(RESUME, JD)
    assert len(fake.calls) == 2
    retry = fake.calls[1]["messages"]
    assert retry[-2]["role"] == "assistant"
    assert retry[-2]["content"][0]["text"] == "this is not json"
    assert "not valid" in retry[-1]["content"][0]["text"]


def test_retries_when_json_fails_the_schema(bedrock):
    fake = bedrock(json.dumps({"resume_skills": []}), GOOD)
    analyze(RESUME, JD)
    assert len(fake.calls) == 2
    assert "required_skills" in fake.calls[1]["messages"][-1]["content"][0]["text"]


def test_truncated_reply_is_told_to_be_shorter(bedrock):
    fake = bedrock((GOOD[:70], "max_tokens"), GOOD)
    analyze(RESUME, JD)
    assert "SHORTER" in fake.calls[1]["messages"][-1]["content"][0]["text"]


def test_gives_up_after_one_retry(bedrock):
    fake = bedrock("nope", "still nope")
    with pytest.raises(AnalyzerError, match="malformed output twice"):
        analyze(RESUME, JD)
    assert len(fake.calls) == 2


# --- errors are safe to show in a browser ---


def test_missing_model_id_is_explained(bedrock, monkeypatch):
    bedrock(GOOD)
    monkeypatch.setattr(get_settings(), "bedrock_model_id", "")
    with pytest.raises(AnalyzerError, match="BEDROCK_MODEL_ID"):
        analyze(RESUME, JD)


@pytest.mark.parametrize(
    ("error", "expected"),
    [
        (
            client_error(
                "AccessDeniedException",
                "User: arn:aws:iam::123456789012:user/dev is not authorized to perform: "
                "bedrock:InvokeModel on resource: "
                "arn:aws:bedrock:ap-southeast-2::foundation-model/x",
            ),
            "isn't allowed",
        ),
        (
            client_error(
                "ValidationException",
                "Invocation of model ID amazon.nova-lite-v1:0 with on-demand throughput isn't "
                "supported. Retry your request with the ID or ARN of an inference profile.",
            ),
            "inference profile ID",
        ),
        (
            client_error("ValidationException", "The provided model identifier is invalid."),
            "doesn't recognise",
        ),
        (client_error("ThrottlingException", "Too many requests"), "busy"),
        (client_error("InternalServerException", "boom"), "InternalServerException"),
    ],
    ids=["access-denied", "needs-inference-profile", "bad-model-id", "throttled", "other"],
)
def test_bedrock_errors_become_safe_messages(bedrock, error, expected):
    bedrock(error)
    with pytest.raises(AnalyzerError) as caught:
        analyze(RESUME, JD)
    message = str(caught.value)
    assert expected in message
    # nothing that identifies the account leaks into a message that reaches the browser
    assert "arn:aws" not in message and "123456789012" not in message


def test_empty_inputs_are_rejected_before_calling_bedrock(bedrock):
    fake = bedrock(GOOD)
    with pytest.raises(AnalyzerError):
        analyze("   ", JD)
    assert fake.calls == []
