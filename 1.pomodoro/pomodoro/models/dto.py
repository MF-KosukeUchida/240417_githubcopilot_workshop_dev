"""
Data Transfer Objects (DTO) & バリデーション

API の入出力データ型と検証ルールを一元管理する。
"""
from datetime import datetime
from typing import Optional


class SettingsDTO:
    """タイマー設定 DTO"""

    def __init__(
        self,
        focus_minutes: int = 25,
        short_break_minutes: int = 5,
        long_break_minutes: int = 15,
        cycles_before_long_break: int = 4,
    ):
        self.focus_minutes = focus_minutes
        self.short_break_minutes = short_break_minutes
        self.long_break_minutes = long_break_minutes
        self.cycles_before_long_break = cycles_before_long_break

    def to_dict(self):
        """dict に変換（JSON シリアライズ用）"""
        return {
            'focus_minutes': self.focus_minutes,
            'short_break_minutes': self.short_break_minutes,
            'long_break_minutes': self.long_break_minutes,
            'cycles_before_long_break': self.cycles_before_long_break,
        }

    @staticmethod
    def from_dict(data: dict):
        """dict から生成"""
        return SettingsDTO(
            focus_minutes=data.get('focus_minutes', 25),
            short_break_minutes=data.get('short_break_minutes', 5),
            long_break_minutes=data.get('long_break_minutes', 15),
            cycles_before_long_break=data.get('cycles_before_long_break', 4),
        )


def validate_settings(data: dict) -> tuple[bool, Optional[str]]:
    """
    設定データをバリデーションする。
    @returns (is_valid, error_message)
    """
    if not data:
        return False, "設定データが空です"

    # 各項目が整数か
    for key in ['focus_minutes', 'short_break_minutes', 'long_break_minutes', 'cycles_before_long_break']:
        if key in data:
            if not isinstance(data[key], int):
                return False, f"{key} は整数である必要があります"
            if data[key] <= 0:
                return False, f"{key} は 1 以上である必要があります"

    return True, None


class SessionDTO:
    """セッション記録 DTO"""

    def __init__(
        self,
        phase_type: str,
        started_at: int,
        ended_at: int,
        duration_seconds: int,
        completed: bool = True,
        session_id: Optional[str] = None,
    ):
        self.session_id = session_id
        self.phase_type = phase_type
        self.started_at = started_at
        self.ended_at = ended_at
        self.duration_seconds = duration_seconds
        self.completed = completed

    def to_dict(self):
        """dict に変換"""
        return {
            'session_id': self.session_id,
            'phase_type': self.phase_type,
            'started_at': self.started_at,
            'ended_at': self.ended_at,
            'duration_seconds': self.duration_seconds,
            'completed': self.completed,
        }

    @staticmethod
    def from_dict(data: dict):
        """dict から生成"""
        return SessionDTO(
            phase_type=data.get('phase_type', 'focus'),
            started_at=data.get('started_at', 0),
            ended_at=data.get('ended_at', 0),
            duration_seconds=data.get('duration_seconds', 0),
            completed=data.get('completed', True),
            session_id=data.get('session_id'),
        )


def validate_session(data: dict) -> tuple[bool, Optional[str]]:
    """
    セッションデータをバリデーションする。
    """
    if not data:
        return False, "セッションデータが空です"

    if 'phase_type' not in data or data['phase_type'] not in ['focus', 'short_break', 'long_break']:
        return False, "phase_type は 'focus', 'short_break', 'long_break' のいずれかである必要があります"

    if 'started_at' not in data or not isinstance(data['started_at'], int) or data['started_at'] < 0:
        return False, "started_at は 0 以上の整数である必要があります"

    if 'ended_at' not in data or not isinstance(data['ended_at'], int) or data['ended_at'] < 0:
        return False, "ended_at は 0 以上の整数である必要があります"

    if 'duration_seconds' not in data or not isinstance(data['duration_seconds'], int) or data['duration_seconds'] < 0:
        return False, "duration_seconds は 0 以上の整数である必要があります"

    return True, None
