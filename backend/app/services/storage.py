from pathlib import Path

from app.core.config import get_settings


class StorageError(Exception):
    """Raised when a file cannot be stored."""


def save_file(key: str, data: bytes, content_type: str = "application/pdf") -> str:
    """Store `data` under `key` (S3 or local disk, per LOCAL_STORAGE). Returns the key."""
    settings = get_settings()
    if settings.local_storage:
        return _save_local(key, data, Path(settings.local_upload_dir))
    return _save_s3(key, data, content_type)


def _save_local(key: str, data: bytes, base_dir: Path) -> str:
    base = base_dir.resolve()
    path = (base / key).resolve()
    if base not in path.parents:  # keys are generated server-side; belt and braces
        raise StorageError("Invalid storage key.")
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    except OSError as exc:
        raise StorageError(f"Could not write file locally: {exc}") from exc
    return key


def _save_s3(key: str, data: bytes, content_type: str) -> str:
    settings = get_settings()
    if not settings.s3_bucket_name:
        raise StorageError("S3_BUCKET_NAME is not set (or set LOCAL_STORAGE=true).")

    import boto3
    from botocore.exceptions import BotoCoreError, ClientError

    try:
        client = boto3.client("s3", region_name=settings.aws_region)
        client.put_object(
            Bucket=settings.s3_bucket_name,
            Key=key,
            Body=data,
            ContentType=content_type,
        )
    except (BotoCoreError, ClientError) as exc:
        raise StorageError(f"S3 upload failed: {exc}") from exc
    return key
