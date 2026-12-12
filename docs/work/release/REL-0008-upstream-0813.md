# REL-0008 0.81.3-codex.1

- Classification: RELEASE
- Status: in_progress

SYNC-0006、PORT-0014に基づく正式化。本人が2026-12-12にprivate commit・push、独立exportのpublic commit・push、tag・GitHub Releaseを自己レビューで問題がない条件で承認。利用者環境へのinstallは含まない。既存作業は分離。テスト、版整合、履歴・差分監査、CIを確認。公開後の修正は既存タグを動かさず次revisionとする。

## 受入範囲

本人が承認したA・Bと除外判断を対象に、自己レビューと検査に合格した候補の公開を許可。実モデルや利用者環境での受入を意味しない。release manifestのpublication欄はタグ作成前のスナップショット。公開結果はGitHubのタグとReleaseで照合する。

旧版の証拠と変更前の配布物を別に保持し、現行の5ファイルと管理用契約を新しいdigestで照合。新規の指示とGit差分、更新・復元試験を含む146件がローカルで成功。private履歴には従前からローカルのホームパスがあるため、履歴の共有は行わない。公開先の履歴とallowlist出力を別に監査する。
