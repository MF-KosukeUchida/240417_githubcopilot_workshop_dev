"""
Service 層: Settings ロジック

ビジネスロジックを集約。Repository へのアクセスを制御。
"""
from pomodoro.models.dto import SettingsDTO, validate_settings
from pomodoro.repositories import settings_repository


def fetch_settings() -> dict:
    """
    設定を取得する。

    @return dict 設定
    """
    dto = settings_repository.get_settings()
    return dto.to_dict()


def update_settings(data: dict) -> tuple[bool, dict | str]:
    """
    設定を更新する。

    @param data 更新データ
    @return (success, result_or_error)
    """
    # バリデーション
    is_valid, error = validate_settings(data)
    if not is_valid:
        return False, error

    # 既存設定とマージ
    current = settings_repository.get_settings()
    dto = SettingsDTO(
        focus_minutes=data.get('focus_minutes', current.focus_minutes),
        short_break_minutes=data.get('short_break_minutes', current.short_break_minutes),
        long_break_minutes=data.get('long_break_minutes', current.long_break_minutes),
        cycles_before_long_break=data.get('cycles_before_long_break', current.cycles_before_long_break),
    )

    # 保存
    settings_repository.save_settings(dto)
    return True, dto.to_dict()
