# Bryan's Garage

台中進口車預約鑑賞網站。客戶由官網上的顧問 LINE 預約看車。

## 庫存諮詢

右下角的「問車」只在 AI Gateway 可用時出現。回答只根據已刊登車輛與公開店務（售價、年份、里程、規格、說明）。看車、試乘、議價會引導到既有的 `/inquiry` LINE 預約。未設定時小工具隱藏，網站其餘功能不受影響。

在 Vercel 專案設定這些環境變數：

| 變數 | 必填 | 說明 |
| --- | --- | --- |
| `AI_GATEWAY_API_KEY` | 本機或其他主機必填 | Vercel AI Gateway API key。部署在 Vercel 時可留空，AI SDK 會用專案 OIDC。 |
| `AI_GATEWAY_MODEL` | 否 | `provider/model`。未設定時使用 `google/gemini-2.5-flash-lite`。 |

金鑰只放在伺服器環境，不要加 `NEXT_PUBLIC_` 前綴。

其餘變數見 `.env.example`（Supabase、工作階段、LINE 登入）。
