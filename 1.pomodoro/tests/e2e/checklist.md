# Pomodoro E2E 最小チェックリスト

## 事前準備
- `cd 1.pomodoro`
- `python app.py` でサーバー起動
- ブラウザで `http://localhost:5000` を開く

## シナリオ 1: 基本操作
- [ ] 初期表示でタイマーが `25:00` である
- [ ] 開始ボタン押下でカウントダウンが進む
- [ ] 開始中に再度ボタン押下で一時停止できる
- [ ] 一時停止中に再度ボタン押下で再開できる
- [ ] リセット押下で `25:00` に戻る

## シナリオ 2: セッション完了と保存
- [ ] テスト用に `focusMinutes` を短く設定して開始する
- [ ] フェーズ完了後に次フェーズへ自動遷移する
- [ ] `POST /api/sessions` が 201 を返している（Networkタブ）

## シナリオ 3: 日次統計
- [ ] 完了セッション後に `GET /api/stats/today` が 200 を返す
- [ ] `completed_count` が増えている
- [ ] `focus_minutes` が完了した作業時間分だけ増える

## 補助確認（任意）
- [ ] `sqlite3 instance/pomodoro.db "select id,phase_type,completed from sessions order by id desc limit 5;"` で保存を確認
