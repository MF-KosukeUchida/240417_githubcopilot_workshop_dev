"""SQLite 接続と初期化ユーティリティ。"""
from __future__ import annotations

import os
import sqlite3


_db_path_override = None


def _project_root() -> str:
    return os.path.dirname(os.path.dirname(__file__))


def _default_db_path() -> str:
    return os.path.join(_project_root(), 'instance', 'pomodoro.db')


def get_database_path() -> str:
    if _db_path_override:
        return _db_path_override
    return _default_db_path()


def set_database_path(path: str):
    """テスト用: DBパスを差し替える。"""
    global _db_path_override
    _db_path_override = path


def reset_database_path():
    """テスト用: DBパス差し替えを解除する。"""
    global _db_path_override
    _db_path_override = None


def get_connection() -> sqlite3.Connection:
    path = get_database_path()
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(schema_path: str | None = None):
    """schema.sql を適用して初期化する。"""
    db_path = get_database_path()
    os.makedirs(os.path.dirname(db_path), exist_ok=True)

    if schema_path is None:
        schema_path = os.path.join(_project_root(), 'db', 'schema.sql')

    with open(schema_path, 'r', encoding='utf-8') as f:
        schema = f.read()

    with get_connection() as conn:
        conn.executescript(schema)
        conn.commit()
