from app.core.database import ensure_sqlite_dir


def test_creates_missing_folder_for_a_configured_sqlite_path(tmp_path):
    target = tmp_path / "nested" / "deeper" / "app.db"
    ensure_sqlite_dir(f"sqlite:///{target.as_posix()}")
    assert target.parent.is_dir()


def test_leaves_memory_and_non_sqlite_urls_alone():
    ensure_sqlite_dir("sqlite://")
    ensure_sqlite_dir("sqlite:///:memory:")
    ensure_sqlite_dir("postgresql://user:pw@host/db")  # not a file path, must not raise
