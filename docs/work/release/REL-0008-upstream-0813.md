# REL-0008 0.81.3-codex.1

- Classification: RELEASE
- Status: complete

SYNC-0006、PORT-0014に基づく正式化。本人が2026-12-12にprivate commit・push、独立exportのpublic commit・push、tag・GitHub Releaseを自己レビューで問題がない条件で承認。利用者環境へのinstallは含まない。既存作業は分離。テスト、版整合、履歴・差分監査、CIを確認。公開後の修正は既存タグを動かさず次revisionとする。

## 受入範囲

本人が承認したA・Bと除外判断を対象に、自己レビューと検査に合格した候補の公開を許可。実モデルや利用者環境での受入を意味しない。release manifestのpublication欄はタグ作成前のスナップショット。公開結果はGitHubのタグとReleaseで照合する。

旧版の証拠と変更前の配布物を別に保持し、現行の5ファイルと管理用契約を新しいdigestで照合。新規の指示とGit差分、更新・復元試験を含む146件がローカルで成功。private履歴には従前からローカルのホームパスがあるため、履歴の共有は行わない。公開先の履歴とallowlist出力を別に監査する。

## 公開確認

[正式Release](https://github.com/yamazaki/codex-starter-kit/releases/tag/v0.81.3-codex.1) を 2026-12-12T05:50:18Z に公開。mainと注釈付きタグの参照先は bb94796ccc975aa0c93dd5159ca445f6b4e6dd39、タグオブジェクトは 5a71fceed0ba0dbc788482d9bd68453f485659d7。公開時点のlatestを確認。公開タグ内のpublicationは作成前の記録を保持し、管理側のみ公開結果を追記した。

- [公開CI](https://github.com/yamazaki/codex-starter-kit/actions/runs/48938133105) と開発側CIはLinux、macOS、WindowsのNode 22で通常・独立exportとも各146件成功。公開履歴の差分は追加22、更新29、削除0。全381ファイルとmanifestの計382ファイルを照合。前版の公開後記録から個人環境の記述と管理設定を除外。
- Gitleaks 8.30.1、TruffleHog 3.100.1、detect-secrets 1.5.0。公式チェックサムと架空入力で検査を確認。両履歴と両ツリーを前2者、両ツリーを後者で検査。外部への資格情報照会は無効。digest、予約ドメインの試験入力、文書例等を分類後、未解決候補0。公開メタデータ検出0。GitHub secret scanningとpush protectionが有効、open secret alertは0。code scanningは分析結果を取得できず未確認。
- 隔離した0.79.2-codex.1の更新処理でGitHubの正式版を取得し5ファイル更新、設定・Hookと利用者所有のAGENTSを保持。再確認でcurrent、snapshotで旧manifestへ復元。実環境への適用や実CodexセッションでのHook起動は実施していない。
