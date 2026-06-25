# Enter Guard — 仕様書

Enter キーで意図せず Submit されてしまうサービスでの誤送信を防ぐ Chrome 拡張。

---

## 1. 背景・目的

- Slack / ChatGPT / Google カレンダーなど「Enter = 送信/確定」が標準の SaaS で、書きかけの内容を誤って送ってしまう事故を防ぎたい。
- ユーザーが指定したホスト名でだけ Enter を握りつぶす、シンプルなツールに振り切る。

## 2. スコープ

### v1 で対応する
- 任意のホスト名を登録 → そのサイトで Enter を無効化
- ホスト単位での ON/OFF トグル
- IME 変換中の Enter は介入しない
- Cmd/Ctrl+Enter は通す（ネイティブの送信ショートカット用の逃げ道）
- popup UI で「今のサイトを追加 / ON-OFF / 削除」
- options page でドメイン一覧の閲覧・編集・削除
- 拡張アイコンのバッジで ON/OFF を可視化

### v1 で対応しない
- 挙動モード切替（disable 一択。modifier / swap は廃止）
- URL パターン / サブパス単位での適用
- サイトごとの除外セレクタ
- 設定の import / export
- 同期ストレージによるマルチデバイス共有

## 3. 機能要件

### 3.1 ドメイン管理
- マッチ粒度: **ホスト名単位**（`location.hostname` をそのまま使用）
- 追加: popup の「このサイトを追加」 / options page の入力フォーム
- 削除: popup の削除ボタン / options page の削除ボタン
- 同一ホスト名の重複登録は不可

### 3.2 サイトごとの設定
```js
{ enabled: boolean }
```
- `enabled: true` でその host の Enter を無効化
- `enabled: false` は「登録は残すが効かせない」状態

### 3.3 対象とする入力要素
- `<input>` / `<textarea>` / `contenteditable="true"`
- それ以外で keydown が発火しても介入しない

### 3.4 通すキー
- Cmd+Enter / Ctrl+Enter（修飾キー付き Enter は素通し）
- IME 変換中の Enter（`isComposing === true` または `keyCode === 229`）

### 3.5 UI
- **popup**: 現在ホスト表示 / 未登録なら「このサイトを追加」/ 登録済みなら有効トグルと削除 / options へのリンク
- **options page**: 追加フォーム + 登録一覧（ホスト / enabled / 削除）
- **バッジ**: 登録 + 有効 = `ON`（緑）、登録のみ = `OFF`（グレー）、未登録 = 非表示

## 4. 非機能要件

- keydown ハンドラは O(1) 判定（host 一致と enabled フラグのみ）
- 外部送信なし。ストレージは `chrome.storage.local` のみ
- 権限: `storage`, `activeTab`, `tabs`, `host_permissions: <all_urls>`

## 5. 技術設計

### 5.1 スタック
- Manifest V3 + バニラ JS（ビルド不要）

### 5.2 ディレクトリ構成
```
enter-guard/
├── manifest.json
├── src/
│   ├── content.js
│   ├── background.js
│   ├── popup/{popup.html, popup.css, popup.js}
│   └── options/{options.html, options.css, options.js}
├── icons/icon{16,48,128}.png
├── SPEC.md
└── README.md
```

### 5.3 ストレージスキーマ
`chrome.storage.local["sites"]`:
```js
{
  "calendar.google.com": { enabled: true },
  "app.slack.com":       { enabled: false }
}
```

### 5.4 content script
- `document.addEventListener('keydown', handler, true)` で capture フェーズ
- 判定順:
  1. `e.key !== 'Enter'` → return
  2. IME 中 → return
  3. `enabled === false` → return
  4. Cmd/Ctrl+Enter → return
  5. ターゲットが editable でない → return
  6. `preventDefault()` + `stopImmediatePropagation()` で送信ハンドラを止める
  7. textarea / contenteditable には改行を自前で挿入（input は何もしない）
- 改行挿入は `execCommand('insertText'|'insertLineBreak')` を優先、失敗時は selection 経由のフォールバック
- `chrome.storage.onChanged` で enabled 状態を即時反映

### 5.5 background (service worker)
- タブ更新・切替を監視してバッジ更新
- `chrome.storage.onChanged` でストレージ変更時に全タブのバッジ再計算

## 6. 設計判断の記録

### なぜ「Enter 無効化」一択にしたか
当初は swap（Enter↔Shift+Enter 逆転）と modifier（Cmd+Enter で送信）の 2 モードを検討した。

- **swap 廃止**: Shift+Enter で送信側を再ディスパッチしてもサイトの送信ハンドラは合成イベント (`isTrusted: false`) を弾く。JS から確実に動作させる方法がない。
- **modifier 廃止**: 「Cmd+Enter で送信」は多くのサイトでネイティブ実装されている（Google カレンダー、ChatGPT、Slack 等）。拡張で modifier モードを能動的に提供する意味が薄く、設定肢を増やすコストの方が大きい。disable モードでも修飾キー付き Enter は通すので、結果として「Cmd+Enter で送信」は自然に使える。

結果、**「素の Enter だけ握りつぶす」最小機能**に振り切った。

## 7. テスト（手動）

| サイト | 期待挙動 |
| --- | --- |
| Google カレンダー (`calendar.google.com`) | 予定編集ダイアログのメモ欄で Enter → 改行、Cmd+Enter → 保存 |
| ChatGPT | Enter で送信されない、Cmd+Enter は素通し |
| Slack | Enter で送信されない、Cmd+Enter は素通し |
| Google 検索（未登録） | 通常通り Enter で検索される |

### IME
- 日本語入力で変換中の Enter（確定）はブロックされない
