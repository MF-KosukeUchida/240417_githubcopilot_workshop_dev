# Pomodoro Timer Webアプリケーション アーキテクチャ案

## 1. 目的と方針

本アプリは、Pomodoroタイマーを中心にしたシングルページ構成のWebアプリとして実装する。

設計方針は以下。

- UI/操作感は添付モックを基準に実装する
- タイマー進行はクライアント側で管理し、サーバーは永続化と集計に集中する
- 将来の機能追加（通知音、自動遷移、認証、クラウド保存）に備え、責務を分離する
- ユニットテストしやすさを優先し、ドメインロジックを副作用から分離する

## 2. 技術スタック

- Backend: Flask
- Frontend: HTML / CSS / JavaScript（バニラ）
- Database: SQLite（初期）
- Test:
  - Python: pytest（API・サービス・リポジトリ）
  - JavaScript: VitestまたはJest（ドメインロジック・状態遷移）

## 3. 推奨ディレクトリ構成

```text
.
├─ architecture.md
├─ 1.pomodoro/
│  ├─ app.py
│  ├─ templates/
│  │  └─ index.html
│  ├─ static/
│  │  ├─ css/
│  │  │  └─ style.css
│  │  └─ js/
│  │     ├─ app.js
│  │     ├─ presentation.js
│  │     ├─ application.js
│  │     ├─ domain/
│  │     │  ├─ timerEngine.js
│  │     │  ├─ timerStateMachine.js
│  │     │  └─ clock.js
│  │     ├─ infrastructure/
│  │     │  ├─ sessionRepository.js
│  │     │  └─ settingsRepository.js
│  │     └─ utils.js
│  ├─ pomodoro/
│  │  ├─ __init__.py
│  │  ├─ routes.py
│  │  ├─ services/
│  │  │  ├─ session_service.py
│  │  │  └─ settings_service.py
│  │  ├─ repositories/
│  │  │  ├─ session_repository.py
│  │  │  └─ settings_repository.py
│  │  └─ models/
│  │     └─ dto.py
│  ├─ db/
│  │  └─ schema.sql
│  ├─ instance/
│  │  └─ pomodoro.db
│  └─ tests/
│     ├─ python/
│     │  ├─ test_routes.py
│     │  ├─ test_services.py
│     │  └─ test_repositories.py
│     └─ js/
│        ├─ timerEngine.test.js
│        └─ timerStateMachine.test.js
```

## 4. レイヤー別アーキテクチャ

### 4.1 Frontend

Frontendは以下3層で分離する。

- Presentation層
  - DOM描画、イベントバインド、UI更新
  - 例: 円形プログレス更新、ボタン活性/非活性切替、ラベル更新
- Application層
  - ユースケース実行（開始、停止、リセット、完了記録）
  - Domain層とInfrastructure層の仲介
- Domain層
  - タイマー計算と状態遷移を純粋関数で保持
  - 副作用なし、ブラウザ依存なし

### 4.2 Backend

BackendはFlaskで以下責務に分離する。

- Routes層
  - HTTP入出力（JSONシリアライズ、ステータスコード、バリデーションエラー返却）
- Services層
  - 業務ロジック（セッション完了時の保存、日次集計の制御）
- Repositories層
  - SQLiteアクセス（SQLの集約）

ルート関数に業務ロジックを直接書かないことで、APIテストとサービステストを分離しやすくする。

## 5. タイマー状態管理（状態機械）

### 5.1 状態

- idle
- running_focus
- running_break_short
- running_break_long
- paused
- completed

### 5.2 イベント

- START
- PAUSE
- RESUME
- RESET
- TICK
- COMPLETE_PHASE

### 5.3 設計原則

- 遷移は state + event -> nextState の関数で一元管理
- 不正遷移はエラーまたは無視の方針を明示
- 経過時間は「開始時刻との差分」で算出し、setIntervalの遅延に依存しない

## 6. 時刻依存の抽象化

テスト容易性のため、Date.now相当はClockインターフェース経由で扱う。

- SystemClock: 本番用
- FakeClock: テスト用（固定時刻・任意時刻進行）

これにより、バックグラウンド復帰や境界値（残り0秒）を再現可能にする。

## 7. API設計（初期版）

- GET /api/settings
  - タイマー設定取得
- POST /api/settings
  - タイマー設定更新
- POST /api/sessions
  - セッション記録（開始/終了時刻、種別、完了可否）
- GET /api/stats/today
  - 今日の完了数・集中時間を返却

### 7.1 レスポンス原則

- Content-TypeはJSONで統一
- 成功: 200 / 201
- 入力不正: 400
- 想定外エラー: 500
- エラーレスポンス形式を統一（code, message, details）

## 8. データ設計（SQLite）

### 8.1 settings

- id
- focus_minutes
- short_break_minutes
- long_break_minutes
- cycles_before_long_break
- updated_at

### 8.2 sessions

- id
- phase_type（focus / short_break / long_break）
- started_at
- ended_at
- duration_seconds
- completed
- created_at

### 8.3 集計

- 初期は都度集計で十分
- 負荷や件数が増えたら日次サマリーテーブルを検討

## 9. テスト戦略

### 9.1 Frontendユニットテスト

- timerEngine:
  - 残り時間計算
  - フェーズ時間計算
  - 0秒境界
- timerStateMachine:
  - 全状態 × 全イベントの遷移表テスト
  - 不正遷移の扱い
- application:
  - 開始/停止/リセット時のユースケース
  - Repositoryモック時の記録処理

### 9.2 Backendユニットテスト

- services:
  - 完了時保存
  - 日次統計計算
- repositories:
  - SQL実行結果
  - 日付境界の抽出
- routes:
  - 正常系・異常系のHTTPステータスとレスポンス形式

### 9.3 最小E2E

- 開始 -> 作業完了 -> セッション保存 -> 今日の進捗反映

E2Eは最小限にし、ユニットテストを厚くしてCI速度と保守性を両立する。

## 10. UI実装ガイド（モック反映）

- 円形プログレスはSVGのstroke-dasharray方式を採用
- 中央タイマー表示は mm:ss 形式
- 主ボタン（開始）と副ボタン（リセット）を視覚的に差別化
- 下部カードで「今日の進捗」（完了数、集中時間）を表示
- レイアウトはモバイルファーストで、デスクトップにも対応

## 11. 開発ステップ

1. Flaskで画面配信（index）と静的ファイル配信を整備
2. HTML/CSSでモック準拠の静的UIを完成
3. Domain層（timerEngine, timerStateMachine, clock）を先に実装・テスト
4. Application層とPresentation層を接続してタイマー動作を完成
5. Flask API（settings, sessions, stats）を実装
6. SQLite保存と日次集計を実装
7. 統合確認と最小E2Eを追加

## 12. 将来拡張時の指針

- 通知音、ブラウザ通知、次フェーズ自動開始はApplication層に追加
- ユーザー認証導入時はRepositoryを差し替え可能な形を維持
- SQLiteから他DBへ移行する際もService層は変更最小化

---

このアーキテクチャは、まず小さく作って確実に動かしつつ、テスト可能性と将来拡張性を両立することを目的とする。
