# 重构前视觉基线 · 2026-12-23

源版本 `ec98ae2`，与 `865c261` 网站代码一致。全部为真实 Chrome 157 无头渲染的原始 PNG。图片仅反映隔离样本，不代表生产数据或真实设备。

[审计](../01-current-audit.md) · [按业务查页面](../02-page-inventory.md) · [校验和](SHA256SUMS.txt)

## 建议先看

| 场景 | 桌面 | 手机宽度 |
| --- | --- | --- |
| 游客找工具 | [首页](screenshots/d-home.png) · [长图](screenshots/d-home-full.png) | [首页](screenshots/m-home.png) · [长图](screenshots/m-home-full.png) |
| 从画廊到创作 | [画廊](screenshots/d-ai-gallery.png) · [创作](screenshots/d-ai-create.png) | [画廊](screenshots/m-ai-gallery.png) · [创作](screenshots/m-ai-create-full.png) |
| 处理业务 | [报销](screenshots/d-reimbursement.png) · [项目](screenshots/d-crm-projects-detail-full.png) | [报销](screenshots/m-reimbursement.png) · [项目](screenshots/m-crm-projects-detail-full.png) |
| 管理权限 | [用户](screenshots/d-admin-users.png) | [用户](screenshots/m-admin-users.png) |

## 如何对照

1. 只在无真实环境配置的临时检出副本复现。使用现有依赖，Flask 使用内存 SQLite、关闭调度和真实邮件，开启客户项目，临时销售账号具有两项专有授权，另有管理员、演示组织、客户和项目各一。汇率请求在本地返回不可用，截图中的失败文案为预设条件。
2. Next 使用隔离构建和本地测试上游。样本为仓库品牌图、一个虚构创作选项、零余额及空任务，未加载生产作品。登录态补拍使用本地 Flask 会话内省。AI 后台未接真实管理服务，记录错误态；注册邮件页没有真实令牌。没有执行收费、外发、真实客户操作或文件上传。
3. 首屏使用 1440×900、768×900、390×844 CSS 像素，DPR 1。关闭浏览器扩展，保留页面原样，等待文档和字体加载。默认主题为 obsidian，首页额外覆盖 github、bright。手机只模拟视口。长图另按文档高度截取，仍以视口宽度裁切。动态时间、散列 ID、图表动画、聚焦光标和滚动条可变化。
4. 同身份、同数据、同视口比较首屏、滚动距离、层级、空态与越权反馈。以下 132 个视图包括 91 个桌面、38 个手机、3 个平板样本，另有 26 张长图。宽度为根元素内容宽/可视宽，单位 px。页面高度取文档高度。状态为最终文档响应，局部切换沿用宿主页状态。图像哈希只核对归档完整性。
5. 文件名 `member-home` 表示已登录销售用户，不代表付费会员。`crm-projects-new` 是缺少客户上下文后的提示，`crm-new-form` 是实际表单。`ai-admin` 为经管理员校验后到主站的落地状态。未记录真实用户信息、表单令牌或网络原始报文。


## 桌面

| 首屏与长图 | 应用与访问路径 | 身份 | 状态 | 宽度 | 页高 |
| --- | --- | --- | --- | --- | --- |
| [d-404](screenshots/d-404.png) | 主站 `/audit-missing` | 游客 | 404 | 1440/1440 | 900 |
| [d-account-email-register](screenshots/d-account-email-register.png) | 主站 `/account/email/register` | 游客 | 200 | 1440/1440 | 900 |
| [d-account-email-register-confirm](screenshots/d-account-email-register-confirm.png) | 主站 `/account/email/register-confirm` | 游客 | 200 | 1440/1440 | 900 |
| [d-account-email-reset](screenshots/d-account-email-reset.png) | 主站 `/account/email/reset` | 游客 | 200 | 1440/1440 | 900 |
| [d-account-email-verify](screenshots/d-account-email-verify.png) | 主站 `/account/email/verify` | 游客 | 200 | 1440/1440 | 900 |
| [d-account-recover](screenshots/d-account-recover.png) | 主站 `/account/recover` | 游客 | 200 | 1440/1440 | 900 |
| [d-account-registration-pending](screenshots/d-account-registration-pending.png) | 主站 `/account/registration/pending` | 游客 | 200 | 1440/1440 | 900 |
| [d-account-security](screenshots/d-account-security.png) | 主站 `/account/security` | 销售 | 200 | 1425/1425 | 950 |
| [d-admin-customer-projects](screenshots/d-admin-customer-projects.png) | 主站 `/admin/customer-projects` | 管理员 | 200 | 1425/1425 | 1903 |
| [d-admin-gallery](screenshots/d-admin-gallery.png) | 主站 `/admin/gallery` | 管理员 | 200 | 1440/1440 | 900 |
| [d-admin-home](screenshots/d-admin-home.png) · [长](screenshots/d-admin-home-full.png) | 主站 `/admin/` | 管理员 | 200 | 1425/1425 | 1522 |
| [d-admin-logs](screenshots/d-admin-logs.png) | 主站 `/admin/logs` | 管理员 | 200 | 1440/1440 | 900 |
| [d-admin-redemption](screenshots/d-admin-redemption.png) | 主站 `/admin/redemption` | 管理员 | 200 | 1440/1440 | 900 |
| [d-admin-settings](screenshots/d-admin-settings.png) | 主站 `/admin/settings` | 管理员 | 200 | 1425/1425 | 1022 |
| [d-admin-tools](screenshots/d-admin-tools.png) | 主站 `/admin/tools` | 管理员 | 200 | 1425/1425 | 2609 |
| [d-admin-users](screenshots/d-admin-users.png) · [长](screenshots/d-admin-users-full.png) | 主站 `/admin/users` | 管理员 | 200 | 1440/1440 | 900 |
| [d-ai-admin](screenshots/d-ai-admin.png) | Gallery `/admin → /admin/gallery` | 管理员 | 200 | 1440/1440 | 900 |
| [d-ai-billing](screenshots/d-ai-billing.png) | Gallery `/billing` | 游客 | 200 | 1440/1440 | 900 |
| [d-ai-create](screenshots/d-ai-create.png) · [长](screenshots/d-ai-create-full.png) | Gallery `/create` | 游客 | 200 | 1425/1425 | 1457 |
| [d-ai-favorites](screenshots/d-ai-favorites.png) | Gallery `/favorites` | 游客 | 200 | 1440/1440 | 900 |
| [d-ai-gallery](screenshots/d-ai-gallery.png) · [长](screenshots/d-ai-gallery-full.png) | Gallery `/gallery` | 游客 | 200 | 1425/1425 | 1322 |
| [d-ai-gallery-detail](screenshots/d-ai-gallery-detail.png) | Gallery `/gallery/audit-sample` | 游客 | 200 | 1425/1425 | 1154 |
| [d-ai-my-images](screenshots/d-ai-my-images.png) | Gallery `/my-images` | 游客 | 200 | 1440/1440 | 900 |
| [d-ai-pricing](screenshots/d-ai-pricing.png) | Gallery `/pricing` | 游客 | 200 | 1425/1425 | 1248 |
| [d-ai-tasks](screenshots/d-ai-tasks.png) | Gallery `/tasks` | 游客 | 200 | 1440/1440 | 900 |
| [d-base64](screenshots/d-base64.png) | 主站 `/tools/base64` | 游客 | 200 | 1425/1425 | 1066 |
| [d-color-convert](screenshots/d-color-convert.png) | 主站 `/tools/color-convert` | 游客 | 200 | 1440/1440 | 900 |
| [d-crm-customers](screenshots/d-crm-customers.png) | 主站 `/customer-projects/customers` | 销售 | 200 | 1425/1425 | 1236 |
| [d-crm-customers-detail](screenshots/d-crm-customers-detail.png) | 主站 `/customer-projects/customers/:id` | 销售 | 200 | 1425/1425 | 958 |
| [d-crm-home](screenshots/d-crm-home.png) · [长](screenshots/d-crm-home-full.png) | 主站 `/customer-projects/` | 销售 | 200 | 1425/1425 | 1661 |
| [d-crm-imports](screenshots/d-crm-imports.png) | 主站 `/customer-projects/imports` | 销售 | 403 | 1440/1440 | 900 |
| [d-crm-lifecycle](screenshots/d-crm-lifecycle.png) | 主站 `/customer-projects/lifecycle` | 销售 | 200 | 1425/1425 | 1622 |
| [d-crm-market-scope](screenshots/d-crm-market-scope.png) | 主站 `/customer-projects/market-scope` | 销售 | 200 | 1425/1425 | 1092 |
| [d-crm-new-form](screenshots/d-crm-new-form.png) · [长](screenshots/d-crm-new-form-full.png) | 主站 `/customer-projects/projects/new?customer_id=…` | 销售 | 200 | 1425/1425 | 1375 |
| [d-crm-projects](screenshots/d-crm-projects.png) | 主站 `/customer-projects/projects` | 销售 | 200 | 1425/1425 | 1074 |
| [d-crm-projects-detail](screenshots/d-crm-projects-detail.png) · [长](screenshots/d-crm-projects-detail-full.png) | 主站 `/customer-projects/projects/:id` | 销售 | 200 | 1425/1425 | 2289 |
| [d-crm-projects-new](screenshots/d-crm-projects-new.png) | 主站 `/customer-projects/projects/new → /customer-projects/customers` | 销售 | 200 | 1425/1425 | 1310 |
| [d-crm-trash](screenshots/d-crm-trash.png) | 主站 `/customer-projects/trash` | 销售 | 403 | 1440/1440 | 900 |
| [d-data-convert](screenshots/d-data-convert.png) | 主站 `/tools/data-convert` | 游客 | 200 | 1425/1425 | 1201 |
| [d-fcst-merge](screenshots/d-fcst-merge.png) · [长](screenshots/d-fcst-merge-full.png) | 主站 `/tools/fcst-merge` | 销售 | 200 | 1425/1425 | 948 |
| [d-fcst-upload](screenshots/d-fcst-upload.png) | 主站 `/tools/fcst-merge` | 销售 | 200 | 1425/1425 | 1049 |
| [d-forgot](screenshots/d-forgot.png) | 主站 `/forgot` | 游客 | 200 | 1425/1425 | 984 |
| [d-hash-calc](screenshots/d-hash-calc.png) | 主站 `/tools/hash-calc` | 游客 | 200 | 1440/1440 | 900 |
| [d-home](screenshots/d-home.png) · [长](screenshots/d-home-full.png) | 主站 `/` | 游客 | 200 | 1425/1425 | 3608 |
| [d-home-bright](screenshots/d-home-bright.png) | 主站 `/` | 游客 | 200 | 1425/1425 | 3608 |
| [d-home-github](screenshots/d-home-github.png) | 主站 `/` | 游客 | 200 | 1425/1425 | 3608 |
| [d-image-compress](screenshots/d-image-compress.png) | 主站 `/tools/image-compress` | 游客 | 200 | 1440/1440 | 900 |
| [d-image-convert](screenshots/d-image-convert.png) | 主站 `/tools/image-convert` | 游客 | 200 | 1440/1440 | 900 |
| [d-image-to-pdf](screenshots/d-image-to-pdf.png) | 主站 `/tools/image-to-pdf` | 游客 | 200 | 1440/1440 | 900 |
| [d-invoice-printer](screenshots/d-invoice-printer.png) · [长](screenshots/d-invoice-printer-full.png) | 主站 `/tools/invoice-printer` | 游客 | 200 | 1425/1425 | 1040 |
| [d-json-formatter](screenshots/d-json-formatter.png) | 主站 `/tools/json-formatter` | 游客 | 200 | 1425/1425 | 1265 |
| [d-login](screenshots/d-login.png) | 主站 `/login` | 游客 | 200 | 1440/1440 | 900 |
| [d-logout](screenshots/d-logout.png) | 主站 `/logout` | 销售 | 200 | 1440/1440 | 900 |
| [d-manager-imports](screenshots/d-manager-imports.png) | 主站 `/customer-projects/imports` | 管理员 | 200 | 1425/1425 | 1277 |
| [d-manager-trash](screenshots/d-manager-trash.png) | 主站 `/customer-projects/trash` | 管理员 | 200 | 1425/1425 | 950 |
| [d-markdown-preview](screenshots/d-markdown-preview.png) | 主站 `/tools/markdown-preview` | 游客 | 200 | 1425/1425 | 983 |
| [d-member-home](screenshots/d-member-home.png) | 主站 `/` | 销售 | 200 | 1425/1425 | 3666 |
| [d-pdf-compress](screenshots/d-pdf-compress.png) | 主站 `/tools/pdf-compress` | 游客 | 200 | 1440/1440 | 900 |
| [d-pdf-merge](screenshots/d-pdf-merge.png) · [长](screenshots/d-pdf-merge-full.png) | 主站 `/tools/pdf-merge` | 游客 | 200 | 1440/1440 | 900 |
| [d-pdf-protect](screenshots/d-pdf-protect.png) | 主站 `/tools/pdf-protect` | 游客 | 200 | 1440/1440 | 900 |
| [d-pdf-rotate](screenshots/d-pdf-rotate.png) | 主站 `/tools/pdf-rotate` | 游客 | 200 | 1440/1440 | 900 |
| [d-pdf-split](screenshots/d-pdf-split.png) | 主站 `/tools/pdf-split` | 游客 | 200 | 1440/1440 | 900 |
| [d-pdf-to-word](screenshots/d-pdf-to-word.png) | 主站 `/tools/pdf-to-word` | 游客 | 200 | 1440/1440 | 900 |
| [d-pdf-watermark](screenshots/d-pdf-watermark.png) | 主站 `/tools/pdf-watermark` | 游客 | 200 | 1440/1440 | 900 |
| [d-privacy](screenshots/d-privacy.png) | 主站 `/privacy` | 游客 | 200 | 1425/1425 | 3301 |
| [d-profile](screenshots/d-profile.png) | 主站 `/profile` | 销售 | 200 | 1440/1440 | 900 |
| [d-qr-gen](screenshots/d-qr-gen.png) | 主站 `/tools/qr-gen` | 游客 | 200 | 1440/1440 | 900 |
| [d-rb-categories](screenshots/d-rb-categories.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 1345 |
| [d-rb-export](screenshots/d-rb-export.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 1338 |
| [d-rb-invoices](screenshots/d-rb-invoices.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 1338 |
| [d-rb-offices](screenshots/d-rb-offices.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 1338 |
| [d-rb-periods](screenshots/d-rb-periods.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 1338 |
| [d-rb-products](screenshots/d-rb-products.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 5436 |
| [d-regex-tester](screenshots/d-regex-tester.png) | 主站 `/tools/regex-tester` | 游客 | 200 | 1440/1440 | 900 |
| [d-register](screenshots/d-register.png) | 主站 `/register` | 游客 | 200 | 1425/1425 | 917 |
| [d-reimbursement](screenshots/d-reimbursement.png) · [长](screenshots/d-reimbursement-full.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 1425/1425 | 1338 |
| [d-signed-billing](screenshots/d-signed-billing.png) · [长](screenshots/d-signed-billing-full.png) | Gallery `/billing` | 销售 | 200 | 1425/1425 | 1317 |
| [d-signed-create](screenshots/d-signed-create.png) | Gallery `/create` | 销售 | 200 | 1425/1425 | 1457 |
| [d-signed-favorites](screenshots/d-signed-favorites.png) | Gallery `/favorites` | 销售 | 200 | 1440/1440 | 900 |
| [d-signed-gallery](screenshots/d-signed-gallery.png) | Gallery `/gallery` | 销售 | 200 | 1425/1425 | 1322 |
| [d-signed-my-images](screenshots/d-signed-my-images.png) | Gallery `/my-images` | 销售 | 200 | 1440/1440 | 900 |
| [d-signed-tasks](screenshots/d-signed-tasks.png) | Gallery `/tasks` | 销售 | 200 | 1440/1440 | 900 |
| [d-sql-formatter](screenshots/d-sql-formatter.png) | 主站 `/tools/sql-formatter` | 游客 | 200 | 1425/1425 | 1119 |
| [d-terms](screenshots/d-terms.png) | 主站 `/terms` | 游客 | 200 | 1425/1425 | 3943 |
| [d-text-dedup](screenshots/d-text-dedup.png) | 主站 `/tools/text-dedup` | 游客 | 200 | 1425/1425 | 926 |
| [d-timestamp](screenshots/d-timestamp.png) | 主站 `/tools/timestamp` | 游客 | 200 | 1440/1440 | 900 |
| [d-unit-convert](screenshots/d-unit-convert.png) | 主站 `/tools/unit-convert` | 游客 | 200 | 1440/1440 | 900 |
| [d-url-codec](screenshots/d-url-codec.png) | 主站 `/tools/url-codec` | 游客 | 200 | 1425/1425 | 1008 |
| [d-uuid-gen](screenshots/d-uuid-gen.png) | 主站 `/tools/uuid-gen` | 游客 | 200 | 1440/1440 | 900 |
| [d-word-to-pdf](screenshots/d-word-to-pdf.png) | 主站 `/tools/word-to-pdf` | 游客 | 200 | 1440/1440 | 900 |
| [d-zip-extractor](screenshots/d-zip-extractor.png) | 主站 `/tools/zip-extractor` | 游客 | 200 | 1425/1425 | 1040 |

## 手机宽度

| 首屏与长图 | 应用与访问路径 | 身份 | 状态 | 宽度 | 页高 |
| --- | --- | --- | --- | --- | --- |
| [m-admin-home](screenshots/m-admin-home.png) · [长](screenshots/m-admin-home-full.png) | 主站 `/admin/` | 管理员 | 200 | 390/390 | 1627 |
| [m-admin-settings](screenshots/m-admin-settings.png) | 主站 `/admin/settings` | 管理员 | 200 | 390/390 | 1761 |
| [m-admin-users](screenshots/m-admin-users.png) · [长](screenshots/m-admin-users-full.png) | 主站 `/admin/users` | 管理员 | 200 | 390/390 | 1315 |
| [m-ai-billing](screenshots/m-ai-billing.png) | Gallery `/billing` | 游客 | 200 | 390/390 | 844 |
| [m-ai-create](screenshots/m-ai-create.png) · [长](screenshots/m-ai-create-full.png) | Gallery `/create` | 游客 | 200 | 390/390 | 2321 |
| [m-ai-gallery](screenshots/m-ai-gallery.png) · [长](screenshots/m-ai-gallery-full.png) | Gallery `/gallery` | 游客 | 200 | 497/390 | 1232 |
| [m-ai-gallery-detail](screenshots/m-ai-gallery-detail.png) | Gallery `/gallery/audit-sample` | 游客 | 200 | 390/390 | 1378 |
| [m-crm-home](screenshots/m-crm-home.png) · [长](screenshots/m-crm-home-full.png) | 主站 `/customer-projects/` | 销售 | 200 | 390/390 | 2491 |
| [m-crm-new-form](screenshots/m-crm-new-form.png) · [长](screenshots/m-crm-new-form-full.png) | 主站 `/customer-projects/projects/new?customer_id=…` | 销售 | 200 | 390/390 | 1825 |
| [m-crm-projects](screenshots/m-crm-projects.png) | 主站 `/customer-projects/projects` | 销售 | 200 | 390/390 | 1401 |
| [m-crm-projects-detail](screenshots/m-crm-projects-detail.png) · [长](screenshots/m-crm-projects-detail-full.png) | 主站 `/customer-projects/projects/:id` | 销售 | 200 | 390/390 | 3709 |
| [m-crm-projects-new](screenshots/m-crm-projects-new.png) | 主站 `/customer-projects/projects/new → /customer-projects/customers` | 销售 | 200 | 390/390 | 1776 |
| [m-fcst-merge](screenshots/m-fcst-merge.png) · [长](screenshots/m-fcst-merge-full.png) | 主站 `/tools/fcst-merge` | 销售 | 200 | 390/390 | 1441 |
| [m-fcst-upload](screenshots/m-fcst-upload.png) | 主站 `/tools/fcst-merge` | 销售 | 200 | 390/390 | 1429 |
| [m-home](screenshots/m-home.png) · [长](screenshots/m-home-full.png) | 主站 `/` | 游客 | 200 | 390/390 | 7923 |
| [m-image-compress](screenshots/m-image-compress.png) | 主站 `/tools/image-compress` | 游客 | 200 | 390/390 | 1130 |
| [m-invoice-printer](screenshots/m-invoice-printer.png) · [长](screenshots/m-invoice-printer-full.png) | 主站 `/tools/invoice-printer` | 游客 | 200 | 390/390 | 1084 |
| [m-json-formatter](screenshots/m-json-formatter.png) | 主站 `/tools/json-formatter` | 游客 | 200 | 390/390 | 1492 |
| [m-login](screenshots/m-login.png) | 主站 `/login` | 游客 | 200 | 390/390 | 898 |
| [m-manager-imports](screenshots/m-manager-imports.png) | 主站 `/customer-projects/imports` | 管理员 | 200 | 390/390 | 1434 |
| [m-manager-trash](screenshots/m-manager-trash.png) | 主站 `/customer-projects/trash` | 管理员 | 200 | 390/390 | 981 |
| [m-markdown-preview](screenshots/m-markdown-preview.png) | 主站 `/tools/markdown-preview` | 游客 | 200 | 390/390 | 1600 |
| [m-member-home](screenshots/m-member-home.png) | 主站 `/` | 销售 | 200 | 390/390 | 8724 |
| [m-navigation](screenshots/m-navigation.png) | 主站 `/` | 销售 | 200 | 390/390 | 9011 |
| [m-pdf-merge](screenshots/m-pdf-merge.png) · [长](screenshots/m-pdf-merge-full.png) | 主站 `/tools/pdf-merge` | 游客 | 200 | 390/390 | 1097 |
| [m-profile](screenshots/m-profile.png) | 主站 `/profile` | 销售 | 200 | 390/390 | 851 |
| [m-rb-categories](screenshots/m-rb-categories.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 2728 |
| [m-rb-export](screenshots/m-rb-export.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 1773 |
| [m-rb-invoices](screenshots/m-rb-invoices.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 1602 |
| [m-rb-offices](screenshots/m-rb-offices.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 1767 |
| [m-rb-periods](screenshots/m-rb-periods.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 1602 |
| [m-rb-products](screenshots/m-rb-products.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 7484 |
| [m-register](screenshots/m-register.png) | 主站 `/register` | 游客 | 200 | 390/390 | 974 |
| [m-reimbursement](screenshots/m-reimbursement.png) · [长](screenshots/m-reimbursement-full.png) | 主站 `/tools/reimbursement` | 销售 | 200 | 390/390 | 1765 |
| [m-signed-billing](screenshots/m-signed-billing.png) · [长](screenshots/m-signed-billing-full.png) | Gallery `/billing` | 销售 | 200 | 390/390 | 2268 |
| [m-signed-tasks](screenshots/m-signed-tasks.png) | Gallery `/tasks` | 销售 | 200 | 390/390 | 844 |
| [m-sql-formatter](screenshots/m-sql-formatter.png) | 主站 `/tools/sql-formatter` | 游客 | 200 | 390/390 | 1322 |
| [m-timestamp](screenshots/m-timestamp.png) | 主站 `/tools/timestamp` | 游客 | 200 | 390/390 | 935 |

## 平板宽度

| 首屏与长图 | 应用与访问路径 | 身份 | 状态 | 宽度 | 页高 |
| --- | --- | --- | --- | --- | --- |
| [t-home](screenshots/t-home.png) | 主站 `/` | 游客 | 200 | 753/753 | 5086 |
| [t-login](screenshots/t-login.png) | 主站 `/login` | 游客 | 200 | 768/768 | 900 |
| [t-pdf-merge](screenshots/t-pdf-merge.png) | 主站 `/tools/pdf-merge` | 游客 | 200 | 753/753 | 1042 |
