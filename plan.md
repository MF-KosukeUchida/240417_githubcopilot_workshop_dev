# Pomodoro Timer 段階的実装計画

## 概要

本計画では、Pomodoro Timerアプリケーションを6つのPhaseに分割し、段階的に実装します。各Phaseは特定の責務を持ち、先行Phaseに依存します。ユニットテストしやすさと検証可能性を重視した粒度分割です。

---

## Phase 1: 基盤整備（Flask + 静的UI）

**目的**: Flaskサーバーの起動、ファイル構成確立、HTML/CSS によるモック再現

**タスク**

1.1 Flask アプリケーション骨組み
- app.py 作成（ルート設定、テンプレート配信）
- templates/index.html 作成（基本HTML構造）
- static/css/style.css 作成（スタイル初版）
- Flask起動確認  
→ http://localhost:5000 で画面を確認可能

1.2 HTML/CSS でモック再現
- タイトル「ポモドーロタイマー」を表示
- ステータス「作業中」表示
- mm:ss 形式の時刻表示（25:00 から開始）
- 円形プログレスバーを SVG で実装
- 開始/リセットボタン配置
- 下部カード「今日の進捗」（4完了、1時間40分表示）
- レスポンシブ対応（モバイル・デスクトップ）

1.3 静的ファイル配信設定
- static/ 配下の CSS・JS を正しく配信
- ホットリロード環境整備（開発効率化）

**成果物**

```
1.pomodoro/
├── app.py（基本Flask設定）
├── templates/
│   └── index.html（静的HTML）
├── static/
│   ├── css/
│   │   └── style.css（モック再現スタイル）
```

**検証方法**

- ブラウザで http://localhost:5000 を開く
- モック画像と見た目が一致することを確認
- レスポンシブデザイン（モバイル幅試しに）を確認

**所要時間**: 1〜2 日

---

## Phase 2: ドメインロジック実装（状態機械 + タイマー計算）

**目的**: ビジネスロジックを純粋関数として実装し、ユニットテスト可能にする

**タスク**

2.1 Clock インターフェース実装
- static/js/domain/clock.js
- SystemClock クラス（本番用）
  - now() メソッド
- FakeClock クラス（テスト用）
  - 固定時刻指定
  - 時刻進行制御

2.2 Timer Engine 実装
- static/js/domain/timerEngine.js
- 残り時間計算関数
  - calculateRemaining(startTime, duration, currentTime)
  - 0秒境界処理
  - フェーズ間遷移判定
- フェーズ時間取得関数
  - getPhaseSeconds(phase, config)
  - config: focus, shortBreak, longBreak, cyclesBeforeLongBreak

2.3 Timer State Machine 実装
- static/js/domain/timerStateMachine.js
- 状態定義（idle, running_focus, running_break_short, running_break_long, paused, completed）
- 遷移関数
  - transition(state, event, context) → nextState
- 分支（不正遷移の処理方針）
- 状態ごとの有効イベント定義

2.4 ユニットテスト（JavaScript）
- static/js/domain/__tests__/timerEngine.test.js
  - 正常な残り時間計算
  - 0秒境界（1秒→0秒→完了）
  - フェーズ長反映
  - 異なる config での動作
- static/js/domain/__tests__/timerStateMachine.test.js
  - 遷移表テスト（全状態 × 主要イベント）
  - 無効遷移の検証
  - イベント後の状態確認
- テスト環境配置（Vite / Jest 選択）

**成果物**

```
1.pomodoro/static/js/
├── domain/
│   ├── clock.js
│   ├── timerEngine.js
│   ├── timerStateMachine.js
│   └── __tests__/
│       ├── timerEngine.test.js
│       └── timerStateMachine.test.js
```

**検証方法**

- npm test でユニットテスト全て green
- 状態遷移表網羅率 100%
- 残り時間計算の境界値テスト合格

**依存**: Phase 1

**所要時間**: 2〜3 日

---

## Phase 3: フロントエンド層統合（Application + Presentation）

**目的**: ドメイン層と UI を連結し、タイマー動作を完成させる

**タスク**

3.1 Application 層実装
- static/js/application.js
- ユースケース関数
  - startSession(config, clock) → state 更新
  - pauseSession(state) → paused 状態
  - resumeSession(state) → running 状態
  - resetSession(state) → idle 状態
  - tickSession(state, clock) → currentTime 反映 + 完了判定
  - completePhase(state) → 次フェーズへ遷移
- 状態遷移の制御（Application が StateMachine を呼び出す）

3.2 Presentation 層実装
- static/js/presentation.js
- state から DOM 更新へのマッピング
- 表示関数群
  - renderTimer(remainingSeconds)
  - renderCircleProgress(percentage)
  - renderPhaseLabel(phaseType)
  - renderButtonStates(state)
  - updateProgression(stats)
- イベントバインド（onclick など）

3.3 App エントリーポイント
- static/js/app.js
- 初期化処理
  - default config 読み込み
  - Clock インスタンス生成（SystemClock）
  - State 初期化（idle）
  - setInterval でタイマーティック（1秒）
- Application と Presentation のワイヤリング
  - ボタン click → Application 呼び出し
  - Application 結果 → Presentation で DOM 更新

3.4 Infrastructure 層準備
- static/js/infrastructure/sessionRepository.js（スタブ）
  - saveSession 関数（未実装、Promise resolve）
- static/js/infrastructure/settingsRepository.js（スタブ）
  - loadSettings 関数（デフォルト設定返却）
  - saveSettings 関数（未実装）

3.5 HTML 更新
- templates/index.html
  - JavaScript ファイルの読み込み順序（domain → application → presentation → app）
  - ボタンに ID 付与（開始、一時停止、リセット）
  - 進捗表示用要素に ID 付与

3.6 統合テスト（手動）
- 開始ボタン押下 → カウントダウン開始
- 一時停止ボタン → 停止、時刻固定
- 再開ボタン → カウントダウン再開
- リセット → 初期値に戻る
- 25分（1500秒）完了 → 自動的に短休憩へ遷移
- 短休憩5分完了 → 次作業セッションへ遷移

**成果物**

```
1.pomodoro/
├── templates/
│   └── index.html（JS読み込み追加）
└── static/js/
    ├── app.js
    ├── application.js
    ├── presentation.js
    ├── infrastructure/
    │   ├── sessionRepository.js（スタブ）
    │   └── settingsRepository.js（スタブ）
```

**検証方法**

- ブラウザ DevTools で state オブジェクトの遷移を確認
- 各操作（開始/停止/リセット）でタイマーが所期どおり動作
- フェーズ自動遷移を確認

**依存**: Phase 2

**所要時間**: 2〜3 日

---

## Phase 4: バックエンド API 実装（Flask ルート・サービス・リポジトリ）

**目的**: 設定取得、セッション保存、統計取得の API を実装

**タスク**

4.1 DTO・バリデーション モデル定義
- pomodoro/models/dto.py
- SettingsDTO（focus, shortBreak, longBreak, cycles）
- SessionDTO（phaseType, startedAt, endedAt, durationSeconds, completed）
- バリデーション関数群

4.2 Repository 層実装
- pomodoro/repositories/settings_repository.py
  - get_settings() → SettingsDTO または default
  - save_settings(dto) → success/failure
- pomodoro/repositories/session_repository.py
  - save_session(dto) → session.id
  - get_sessions_today() → List[SessionDTO]

4.3 Service 層実装
- pomodoro/services/settings_service.py
  - fetch_settings() → Repository コール
  - update_settings(dto) → バリデーション + Repository
- pomodoro/services/session_service.py
  - record_session(dto) → Repository コール
  - get_today_stats() → { completed_count, focus_minutes }

4.4 Routes 層実装
- pomodoro/routes.py
- GET /api/settings
  - response: { focus_minutes, short_break_minutes, … }
- POST /api/settings
  - request: { focus_minutes, … }
  - response: { status, message }
- POST /api/sessions
  - request: { phase_type, started_at, ended_at, completed }
  - response: { session_id, status }
- GET /api/stats/today
  - response: { completed_count, focus_minutes }
- エラーハンドリング
  - 400（入力不正）
  - 500（予期せぬエラー）
  - レスポンス形式統一：{ code, message, details }

4.5 API テスト（Python pytest）
- tests/python/test_routes.py
  - 各エンドポイント正常系
  - バリデーションエラー系（400）
  - ステータスコード確認
- tests/python/test_services.py
  - Service ロジック単体
  - Mock Repository 使用
- tests/python/test_repositories.py
  - Repository 動作確認（まだ DB なし、メモリ実装可）

4.6 Frontend 統合準備
- static/js/infrastructure/sessionRepository.js（実装版）
  - API コール（POST /api/sessions）
- static/js/infrastructure/settingsRepository.js（実装版）
  - API コール（GET/POST /api/settings）
- fetch 関数の共通化
  - エラーハンドリング
  - タイムアウト設定

**成果物**

```
1.pomodoro/
├── pomodoro/
│   ├── routes.py
│   ├── services/
│   │   ├── settings_service.py
│   │   └── session_service.py
│   ├── repositories/
│   │   ├── settings_repository.py
│   │   └── session_repository.py
│   └── models/
│       └── dto.py
├── tests/python/
│   ├── test_routes.py
│   ├── test_services.py
│   └── test_repositories.py
```

**検証方法**

- pytest で全テスト green
- curl / Postman でエンドポイントを手動テスト
- Frontend 側で fetch 呼び出し確認（DevTools Network）

**依存**: Phase 1, 3

**所要時間**: 2〜3 日

---

## Phase 5: データベース統合（SQLite + 日次集計）

**目的**: セッション履歴を永続化し、日次統計を実装

**タスク**

5.1 Database スキーマ定義・マイグレーション
- db/schema.sql
  - settings テーブル（id, focus_minutes, …, updated_at）
  - sessions テーブル（id, phase_type, started_at, ended_at, …, created_at）
  - マイグレーション実行スクリプト

5.2 Repository 層を SQLite 連携へ
- pomodoro/repositories/settings_repository.py
  - SQLite 接続・クエリ実装
- pomodoro/repositories/session_repository.py
  - session INSERT / SELECT 実装
  - 日付クエリ（today filter）

5.3 日次集計ロジック
- pomodoro/services/session_service.py
  - get_today_stats()
    - sessions テーブルから当日レコード抽出
    - completed=True のカウント
    - duration_seconds 合計 → focus_minutes 変換

5.4 DB テスト
- tests/python/test_repositories.py（SQLite 版）
  - in-memory DB 使用（テスト高速化）
  - INSERT/SELECT 確認
  - 日付境界テスト（明日日付で filter 確認）

5.5 Frontend との連携
- static/js/infrastructure/sessionRepository.js
  - POST /api/sessions でセッション保存
  - レスポンスで sessionId 取得確認
- static/js/application.js
  - フェーズ完了時に sessionRepository.saveSession() コール

**成果物**

```
1.pomodoro/
├── db/
│   └── schema.sql
├── instance/
│   └── pomodoro.db（実行時生成）
├── pomodoro/
│   ├── repositories/（SQLite 版）
│   └── services/（集計ロジック）
└── tests/python/（DB テスト）
```

**検証方法**

- pytest で DB テスト全て green
- ブラウザでセッション実行後、データベースを確認（sqlite3 CLI）
- 複数セッション → stats/today で集計確認

**依存**: Phase 4

**所要時間**: 2 日

---

## Phase 6: テスト充実・E2E 統合検証

**目的**: 品質の最終確認、E2E シナリオ検証

**タスク**

6.1 Frontend ユニットテスト追加
- tests/js/timerEngine.test.js（拡充）
- tests/js/timerStateMachine.test.js（拡充）
- tests/js/application.test.js
  - startSession, pauseSession, \*\*等の動作
  - Mock Repository で記録確認

6.2 Backend ユニットテスト拡充
- tests/python/test_routes.py
  - エッジケース（負値、必須欠落）
- tests/python/test_services.py
  - 集計ロジック（複数セッション、0件）

6.3 最小 E2E テスト
- tests/e2e/（Selenium / Playwright などで実装、または手動 checklist）
- シナリオ
  1. 開始ボタン → "作業中" 表示確認
  2. 25分待たず強制完了（テスト用短縮）
  3. セッション保存確認（DB）
  4. 画面の進捗更新確認（4完了）

6.4 パフォーマンス確認
- タイマー計算が毎秒ズレないことを確認
- API レスポンス時間（< 200ms 目安）
- UI 更新のカクつき確認

6.5 ドキュメント整備
- API ドキュメント（エンドポイント仕様）
- セットアップ手順（DB 初期化、Flask 起動）
- テスト実行方法（pytest, npm test）

**成果物**

```
1.pomodoro/
├── tests/
│   ├── python/（完全版）
│   ├── js/（完全版）
│   └── e2e/（最小版）
├── README.md（セットアップ・テスト実行手順）
```

**検証方法**

- npm test & pytest で全テスト green
- E2E シナリオ完走
- 本番環境相当で 1 時間連続稼働テスト

**依存**: Phase 5

**所要時間**: 2～3 日

---

## 実装優先度・依存関係図

```
Phase 1（Flask + UI）
      ↓
Phase 2（Domain Logic）
      ↓
Phase 3（Frontend 統合）
      ↓
Phase 4（API 実装）
      ↓
Phase 5（DB 統合）
      ↓
Phase 6（テスト・E2E）
```

**依存のない並行作業可能部分**
- Phase 3 と Phase 4 は実装開始を重ねてもよい（API を先行）
- Phase 2 のテストと Phase 3 の実装を重ねてもよい

---

## タイムライン（目安）

| Phase | FE/BE 配分 | 所要日数 | 累積 |
|-------|-----------|--------|------|
| 1     | FE        | 1-2    | 1-2  |
| 2     | FE        | 2-3    | 3-5  |
| 3     | FE        | 2-3    | 5-8  |
| 4     | BE        | 2-3    | 7-11 |
| 5     | BE        | 2      | 9-13 |
| 6     | Both      | 2-3    | 11-16 |

**全体所要時間**: 11～16 営業日（フルタイム実装を想定）

---

## 各 Phase 開始の Go/NoGo チェック

**Phase → Next へ進む条件**

- Phase 1 → 2: ブラウザで UI が表示できた
- Phase 2 → 3: ユニットテスト 100% green
- Phase 3 → 4: ブラウザでタイマー動作確認（開始/停止/リセット）
- Phase 4 → 5: Postman で API 動作確認
- Phase 5 → 6: DB に record 保存確認
- Phase 6 → Release: E2E シナリオ全ケース合格

---

## 実装中の意思決定ポイント

1. **JavaScript テストフレームワーク**
   - Vitest（高速、ES Module 対応）推奨
   - Jest でも OK（セットアップすこし重い）

2. **非同期タイマー実装**
   - setInterval 派: シンプル、ブラウザ標準
   - requestAnimationFrame 派: より正確、複雑
   → setInterval + 時刻差分計算で OK

3. **DB マイグレーション**
   - 初期版は schema.sql を手動実行
   - 後に Alembic など導入検討

4. **認証・ユーザー分離**
   - MVP では不要、Phase 7 以降で実装

---

このアプローチにより、作動確認を早期に行いつつ、テスト可能な構造を保ちながら段階的に完成度を高めることができます。
