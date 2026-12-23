# 路由核对表

[页面清单](../02-page-inventory.md) · [功能保护](../03-function-protection.md)

源于 `ec98ae2` 隔离实例的 Flask URL map 和 Next 的 route.ts 静态导出。包含表单提交、下载、历史别名、静态与诊断规则。列出规则仅表示存在，不表示公开、启用或已请求。省略框架自动生成的 HEAD 和 OPTIONS。动态段沿用框架写法。禁止依据清单批量请求写接口。

## Flask · 255 条规则

| 方法 | 路径模式 | 端点 |
| --- | --- | --- |
| GET | `/` | `home` |
| GET,POST | `/account/email/<purpose>` | `account_security.email_action` |
| GET,POST | `/account/recover` | `account_security.recover` |
| GET | `/account/registration/complete` | `account_security.registration_complete` |
| GET,POST | `/account/registration/pending` | `account_security.registration_pending` |
| GET,POST | `/account/security` | `account_security.security` |
| GET | `/admin/` | `admin.dashboard` |
| GET | `/admin/customer-projects` | `admin.customer_projects_settings` |
| POST | `/admin/customer-projects/bootstrap` | `admin.customer_projects_bootstrap` |
| POST | `/admin/customer-projects/business-calendar` | `admin.customer_projects_business_calendar_update` |
| POST | `/admin/customer-projects/business-calendar/<string:override_id>/delete` | `admin.customer_projects_business_calendar_delete` |
| POST | `/admin/customer-projects/export-policy` | `admin.customer_projects_export_policy_update` |
| POST | `/admin/customer-projects/members/<int:user_id>` | `admin.customer_projects_member_update` |
| POST | `/admin/customer-projects/reminder-policy` | `admin.customer_projects_reminder_policy_update` |
| GET | `/admin/gallery` | `admin.gallery` |
| POST | `/admin/gallery/curated` | `admin.gallery_curated_upload` |
| POST | `/admin/gallery/curated/<string:image_id>/delete` | `admin.gallery_curated_delete` |
| POST | `/admin/gallery/curated/<string:image_id>/update` | `admin.gallery_curated_update` |
| POST | `/admin/gallery/images/<string:image_id>/delete` | `admin.gallery_delete` |
| POST | `/admin/gallery/images/<string:image_id>/moderation` | `admin.gallery_moderate` |
| POST | `/admin/gallery/providers/<string:provider_id>` | `admin.gallery_update_provider_route` |
| POST | `/admin/gallery/workflows/<string:workflow_id>` | `admin.gallery_update_workflow_route` |
| GET | `/admin/logs` | `admin.logs` |
| GET | `/admin/redemption` | `admin.redemption` |
| POST | `/admin/redemption/generate` | `admin.redemption_generate` |
| GET,POST | `/admin/settings` | `admin.settings` |
| GET | `/admin/tools` | `admin.tools` |
| POST | `/admin/tools/<string:tool_id>/toggle` | `admin.toggle_tool` |
| GET | `/admin/users` | `admin.users` |
| POST | `/admin/users/<int:user_id>/credits` | `admin.set_user_credits` |
| POST | `/admin/users/<int:user_id>/delete` | `admin.delete_user` |
| POST | `/admin/users/<int:user_id>/limit` | `admin.set_user_limit` |
| POST | `/admin/users/<int:user_id>/nickname` | `admin.set_user_nickname` |
| POST | `/admin/users/<int:user_id>/password-reset` | `admin.issue_password_reset` |
| POST | `/admin/users/<int:user_id>/plan` | `admin.set_user_plan` |
| POST | `/admin/users/<int:user_id>/toggle` | `admin.toggle_user` |
| POST | `/admin/users/<int:user_id>/tools/<string:tool_id>/toggle-access` | `admin.toggle_user_tool_access` |
| GET | `/api/exchange-rate` | `exchange_rate` |
| GET | `/api/mobile/account` | `mobile_api.account_info` |
| POST | `/api/mobile/account/logout-all` | `mobile_api.logout_all` |
| POST | `/api/mobile/account/password` | `mobile_api.setup_password` |
| POST | `/api/mobile/binding/confirm` | `mobile_api.binding_confirm` |
| POST | `/api/mobile/binding/prepare` | `mobile_api.binding_prepare` |
| GET | `/api/mobile/bootstrap` | `mobile_api.mobile_bootstrap` |
| POST | `/api/mobile/customers` | `mobile_api.mobile_customer_create` |
| GET | `/api/mobile/dashboard/<int:period_id>` | `mobile_api.mobile_dashboard` |
| GET | `/api/mobile/dispatch/<int:period_id>` | `mobile_api.mobile_dispatch_get` |
| PUT | `/api/mobile/dispatch/<int:period_id>` | `mobile_api.mobile_dispatch_save` |
| GET | `/api/mobile/invoices` | `mobile_api.mobile_invoices` |
| POST | `/api/mobile/invoices` | `mobile_api.mobile_upload` |
| GET | `/api/mobile/invoices/<int:invoice_id>` | `mobile_api.mobile_detail` |
| POST | `/api/mobile/invoices/<int:invoice_id>/confirm` | `mobile_api.mobile_confirm` |
| GET | `/api/mobile/invoices/<int:invoice_id>/file` | `mobile_api.mobile_file` |
| POST | `/api/mobile/invoices/<int:invoice_id>/recognize` | `mobile_api.mobile_recognize` |
| POST | `/api/mobile/logout` | `mobile_api.mobile_logout` |
| POST | `/api/mobile/periods` | `mobile_api.mobile_period_create` |
| POST | `/api/mobile/session` | `mobile_api.mobile_login` |
| POST | `/api/mobile/session/password` | `mobile_api.mobile_password_login` |
| DELETE | `/api/v1/customer-projects/competitors/<string:competitor_id>` | `customer_projects_api.api_delete_competitor` |
| PATCH | `/api/v1/customer-projects/competitors/<string:competitor_id>` | `customer_projects_api.api_update_competitor` |
| DELETE | `/api/v1/customer-projects/materials/<string:material_id>` | `customer_projects_api.api_delete_material` |
| PATCH | `/api/v1/customer-projects/materials/<string:material_id>` | `customer_projects_api.api_update_material_commercial` |
| POST | `/api/v1/customer-projects/materials/<string:material_id>/competitors` | `customer_projects_api.api_add_competitor` |
| GET | `/api/v1/customer-projects/projects` | `customer_projects_api.list_projects` |
| POST | `/api/v1/customer-projects/projects` | `customer_projects_api.api_create_project` |
| DELETE | `/api/v1/customer-projects/projects/<string:project_id>` | `customer_projects_api.api_delete_project` |
| GET | `/api/v1/customer-projects/projects/<string:project_id>` | `customer_projects_api.api_get_project` |
| PATCH | `/api/v1/customer-projects/projects/<string:project_id>` | `customer_projects_api.api_update_project` |
| POST | `/api/v1/customer-projects/projects/<string:project_id>/activities` | `customer_projects_api.api_add_activity` |
| POST | `/api/v1/customer-projects/projects/<string:project_id>/comments` | `customer_projects_api.api_add_comment` |
| POST | `/api/v1/customer-projects/projects/<string:project_id>/derive` | `customer_projects_api.api_derive_project` |
| POST | `/api/v1/customer-projects/projects/<string:project_id>/materials` | `customer_projects_api.api_add_material` |
| POST | `/api/v1/customer-projects/projects/<string:project_id>/reactivate` | `customer_projects_api.api_reactivate_project` |
| POST | `/api/v1/customer-projects/projects/<string:project_id>/stage-transitions` | `customer_projects_api.api_transition_stage` |
| GET | `/api/v1/customer-projects/reports/lifecycle` | `customer_projects_api.api_lifecycle_report` |
| POST | `/api/v1/customer-projects/trash/projects/<string:project_id>/restore` | `customer_projects_api.api_restore_project` |
| GET | `/auth/internal/gallery/session` | `auth.gallery_session` |
| GET | `/auth/mobile/bindings` | `mobile_binding.bindings` |
| DELETE | `/auth/mobile/bindings/<int:identity_id>` | `mobile_binding.unbind` |
| POST | `/auth/mobile/challenge` | `mobile_binding.binding_challenge` |
| GET | `/create` | `gallery_external_redirect` |
| GET | `/customer-projects/` | `customer_projects.dashboard` |
| POST | `/customer-projects/competitors/<string:competitor_id>/delete` | `customer_projects.competitor_delete` |
| POST | `/customer-projects/competitors/<string:competitor_id>/edit` | `customer_projects.competitor_edit` |
| GET,POST | `/customer-projects/customers` | `customer_projects.customers` |
| GET | `/customer-projects/customers/<string:customer_id>` | `customer_projects.customer_detail` |
| POST | `/customer-projects/customers/<string:customer_id>/contacts` | `customer_projects.customer_add_contact` |
| POST | `/customer-projects/customers/<string:customer_id>/grade` | `customer_projects.customer_update_grade` |
| GET | `/customer-projects/imports` | `customer_projects.project_imports` |
| POST | `/customer-projects/imports/<string:batch_id>/commit` | `customer_projects.project_import_commit` |
| POST | `/customer-projects/imports/<string:batch_id>/revert` | `customer_projects.project_import_revert` |
| POST | `/customer-projects/imports/preview` | `customer_projects.project_import_preview` |
| GET | `/customer-projects/imports/template.xlsx` | `customer_projects.project_import_template` |
| GET | `/customer-projects/lifecycle` | `customer_projects.lifecycle_report` |
| GET | `/customer-projects/market-scope` | `customer_projects.market_scope_report` |
| POST | `/customer-projects/materials/<string:material_id>/commercial` | `customer_projects.material_update_commercial` |
| POST | `/customer-projects/materials/<string:material_id>/competitors` | `customer_projects.material_add_competitor` |
| POST | `/customer-projects/materials/<string:material_id>/delete` | `customer_projects.material_delete` |
| GET | `/customer-projects/projects` | `customer_projects.projects` |
| GET | `/customer-projects/projects/<string:project_id>` | `customer_projects.project_detail` |
| POST | `/customer-projects/projects/<string:project_id>/activities` | `customer_projects.project_add_activity` |
| POST | `/customer-projects/projects/<string:project_id>/comments` | `customer_projects.project_add_comment` |
| POST | `/customer-projects/projects/<string:project_id>/delete` | `customer_projects.project_delete` |
| POST | `/customer-projects/projects/<string:project_id>/derive` | `customer_projects.project_derive` |
| POST | `/customer-projects/projects/<string:project_id>/edit` | `customer_projects.project_edit` |
| POST | `/customer-projects/projects/<string:project_id>/materials` | `customer_projects.project_add_material` |
| POST | `/customer-projects/projects/<string:project_id>/members` | `customer_projects.project_add_member` |
| POST | `/customer-projects/projects/<string:project_id>/members/<string:member_id>/notifications` | `customer_projects.project_member_notifications` |
| POST | `/customer-projects/projects/<string:project_id>/reactivate` | `customer_projects.project_reactivate` |
| POST | `/customer-projects/projects/<string:project_id>/reminder-settings` | `customer_projects.project_reminder_settings` |
| POST | `/customer-projects/projects/<string:project_id>/stage` | `customer_projects.project_transition` |
| GET | `/customer-projects/projects/export.xlsx` | `customer_projects.projects_export` |
| GET,POST | `/customer-projects/projects/new` | `customer_projects.project_new` |
| GET | `/customer-projects/trash` | `customer_projects.trash` |
| POST | `/customer-projects/trash/projects/<string:project_id>/restore` | `customer_projects.project_restore` |
| POST | `/customer-projects/views` | `customer_projects.project_view_create` |
| POST | `/customer-projects/views/<string:view_id>/delete` | `customer_projects.project_view_delete` |
| GET | `/diag` | `diag` |
| GET | `/favicon.ico` | `favicon_ico` |
| GET,POST | `/forgot` | `auth.forgot_password` |
| GET | `/gallery` | `gallery_external_redirect` |
| GET | `/healthz` | `healthz` |
| GET | `/internal/gallery/session` | `auth.gallery_session` |
| GET,POST | `/login` | `auth.login` |
| GET,POST | `/logout` | `auth.logout` |
| GET | `/privacy` | `privacy` |
| GET | `/profile` | `auth.profile` |
| POST | `/profile` | `auth.profile_update` |
| GET,POST | `/register` | `auth.register` |
| GET | `/static/<path:filename>` | `static` |
| GET | `/terms` | `terms` |
| GET | `/tools/base64/` | `base64.index` |
| GET | `/tools/base64/download/<filename>` | `base64.download` |
| POST | `/tools/base64/process` | `base64.process` |
| GET | `/tools/color-convert/` | `color_convert.index` |
| POST | `/tools/color-convert/process` | `color_convert.process` |
| GET | `/tools/data-convert/` | `data_convert.index` |
| GET | `/tools/data-convert/download/<filename>` | `data_convert.download` |
| POST | `/tools/data-convert/process` | `data_convert.process` |
| GET | `/tools/fcst-merge/` | `fcst_merge.index` |
| GET | `/tools/fcst-merge/api/pn` | `fcst_merge.pn_list` |
| POST | `/tools/fcst-merge/api/pn` | `fcst_merge.pn_create` |
| DELETE | `/tools/fcst-merge/api/pn/<int:row_id>` | `fcst_merge.pn_delete` |
| PUT | `/tools/fcst-merge/api/pn/<int:row_id>` | `fcst_merge.pn_update` |
| GET | `/tools/fcst-merge/api/pn/export` | `fcst_merge.pn_export` |
| POST | `/tools/fcst-merge/api/pn/import` | `fcst_merge.pn_import` |
| GET | `/tools/fcst-merge/api/pn/stats` | `fcst_merge.pn_stats` |
| GET | `/tools/fcst-merge/download/<path:filename>` | `fcst_merge.download` |
| POST | `/tools/fcst-merge/process` | `fcst_merge.process` |
| GET | `/tools/hash-calc/` | `hash_calc.index` |
| POST | `/tools/hash-calc/process` | `hash_calc.process` |
| GET | `/tools/image-compress/` | `image_compress.index` |
| GET | `/tools/image-compress/download/<path:filename>` | `image_compress.download` |
| POST | `/tools/image-compress/process` | `image_compress.process` |
| GET | `/tools/image-convert/` | `image_convert.index` |
| GET | `/tools/image-convert/download/<filename>` | `image_convert.download` |
| POST | `/tools/image-convert/process` | `image_convert.process` |
| GET | `/tools/image-to-pdf/` | `image_to_pdf.index` |
| GET | `/tools/image-to-pdf/download/<filename>` | `image_to_pdf.download` |
| POST | `/tools/image-to-pdf/process` | `image_to_pdf.process` |
| GET | `/tools/invoice-printer/` | `invoice_printer.index` |
| POST | `/tools/invoice-printer/analyze` | `invoice_printer.analyze` |
| GET | `/tools/json-formatter/` | `json_formatter.index` |
| POST | `/tools/json-formatter/process` | `json_formatter.process` |
| GET | `/tools/markdown-preview/` | `markdown_preview.index` |
| POST | `/tools/markdown-preview/process` | `markdown_preview.process` |
| GET | `/tools/pdf-compress/` | `pdf_compress.index` |
| GET | `/tools/pdf-compress/download/<filename>` | `pdf_compress.download` |
| POST | `/tools/pdf-compress/process` | `pdf_compress.process` |
| GET | `/tools/pdf-merge/` | `pdf_merge.index` |
| GET | `/tools/pdf-merge/download/<path:filename>` | `pdf_merge.download` |
| POST | `/tools/pdf-merge/process` | `pdf_merge.process` |
| GET | `/tools/pdf-protect/` | `pdf_protect.index` |
| GET | `/tools/pdf-protect/download/<filename>` | `pdf_protect.download` |
| POST | `/tools/pdf-protect/process` | `pdf_protect.process` |
| GET | `/tools/pdf-rotate/` | `pdf_rotate.index` |
| GET | `/tools/pdf-rotate/download/<path:filename>` | `pdf_rotate.download` |
| POST | `/tools/pdf-rotate/process` | `pdf_rotate.process` |
| GET | `/tools/pdf-split/` | `pdf_split.index` |
| GET | `/tools/pdf-split/download/<path:filename>` | `pdf_split.download` |
| POST | `/tools/pdf-split/process` | `pdf_split.process` |
| GET | `/tools/pdf-to-word/` | `pdf_to_word.index` |
| GET | `/tools/pdf-to-word/download/<path:filename>` | `pdf_to_word.download` |
| POST | `/tools/pdf-to-word/process` | `pdf_to_word.process` |
| GET | `/tools/pdf-watermark/` | `pdf_watermark.index` |
| GET | `/tools/pdf-watermark/download/<path:filename>` | `pdf_watermark.download` |
| POST | `/tools/pdf-watermark/process` | `pdf_watermark.process` |
| GET | `/tools/qr-gen/` | `qr_gen.index` |
| GET | `/tools/qr-gen/download/<filename>` | `qr_gen.download` |
| POST | `/tools/qr-gen/process` | `qr_gen.process` |
| GET | `/tools/regex-tester/` | `regex_tester.index` |
| POST | `/tools/regex-tester/process` | `regex_tester.process` |
| GET | `/tools/reimbursement/` | `reimbursement.index` |
| PUT | `/tools/reimbursement/api/aux/<int:period_id>` | `reimbursement.save_aux` |
| GET | `/tools/reimbursement/api/bootstrap` | `reimbursement.bootstrap` |
| GET | `/tools/reimbursement/api/categories` | `reimbursement.list_categories` |
| POST | `/tools/reimbursement/api/categories` | `reimbursement.create_category` |
| DELETE | `/tools/reimbursement/api/categories/<int:category_id>` | `reimbursement.remove_category` |
| PUT | `/tools/reimbursement/api/categories/<int:category_id>` | `reimbursement.update_category` |
| POST | `/tools/reimbursement/api/customers` | `reimbursement.create_customer_from_invoice` |
| GET | `/tools/reimbursement/api/export/<kind>/<int:period_id>` | `reimbursement.export_xls` |
| GET | `/tools/reimbursement/api/invoices` | `reimbursement.list_invoices` |
| POST | `/tools/reimbursement/api/invoices` | `reimbursement.create_invoice` |
| DELETE | `/tools/reimbursement/api/invoices/<int:invoice_id>` | `reimbursement.remove_invoice` |
| PUT | `/tools/reimbursement/api/invoices/<int:invoice_id>` | `reimbursement.update_invoice` |
| GET | `/tools/reimbursement/api/offices` | `reimbursement.list_offices` |
| POST | `/tools/reimbursement/api/offices` | `reimbursement.create_office` |
| DELETE | `/tools/reimbursement/api/offices/<int:office_id>` | `reimbursement.remove_office` |
| PUT | `/tools/reimbursement/api/offices/<int:office_id>` | `reimbursement.update_office` |
| POST | `/tools/reimbursement/api/periods` | `reimbursement.create_period` |
| DELETE | `/tools/reimbursement/api/periods/<int:period_id>` | `reimbursement.remove_period` |
| PUT | `/tools/reimbursement/api/periods/<int:period_id>` | `reimbursement.update_period` |
| POST | `/tools/reimbursement/api/periods/<int:period_id>/activate` | `reimbursement.activate_period` |
| GET | `/tools/reimbursement/api/periods/<int:period_id>/audits` | `reimbursement.list_audits` |
| GET | `/tools/reimbursement/api/periods/<int:period_id>/invoices/print` | `reimbursement.print_period_invoices` |
| POST | `/tools/reimbursement/api/periods/<int:period_id>/toll-allocation` | `reimbursement.allocate_tolls` |
| POST | `/tools/reimbursement/api/periods/<int:period_id>/toll-allocation/undo` | `reimbursement.undo_tolls` |
| POST | `/tools/reimbursement/api/periods/next` | `reimbursement.create_next_period` |
| GET | `/tools/reimbursement/api/product-lines` | `reimbursement.list_product_lines` |
| POST | `/tools/reimbursement/api/product-lines` | `reimbursement.create_product_line` |
| DELETE | `/tools/reimbursement/api/product-lines/<int:product_line_id>` | `reimbursement.remove_product_line` |
| PUT | `/tools/reimbursement/api/product-lines/<int:product_line_id>` | `reimbursement.update_product_line` |
| GET | `/tools/reimbursement/api/summary/<int:period_id>` | `reimbursement.period_summary` |
| POST | `/tools/reimbursement/cover-data` | `reimbursement.cover_data` |
| GET | `/tools/reimbursement/debug` | `reimbursement.debug_info` |
| POST | `/tools/reimbursement/delete-period` | `reimbursement.delete_period` |
| GET | `/tools/reimbursement/download-template/<template_id>` | `reimbursement.download_template` |
| POST | `/tools/reimbursement/export-cover` | `reimbursement.export_cover` |
| POST | `/tools/reimbursement/export-details` | `reimbursement.export_details` |
| GET | `/tools/reimbursement/load/<period>` | `reimbursement.load_state` |
| POST | `/tools/reimbursement/ocr` | `reimbursement.ocr` |
| GET | `/tools/reimbursement/periods` | `reimbursement.list_periods` |
| GET | `/tools/reimbursement/preview/<filename>` | `reimbursement.preview` |
| GET | `/tools/reimbursement/reference` | `reimbursement.reference_data` |
| POST | `/tools/reimbursement/rename-period` | `reimbursement.rename_period` |
| POST | `/tools/reimbursement/save` | `reimbursement.save_state` |
| GET | `/tools/reimbursement/templates` | `reimbursement.list_templates` |
| POST | `/tools/reimbursement/upload` | `reimbursement.upload` |
| GET | `/tools/sql-formatter/` | `sql_formatter.index` |
| POST | `/tools/sql-formatter/process` | `sql_formatter.process` |
| GET | `/tools/text-dedup/` | `text_dedup.index` |
| POST | `/tools/text-dedup/process` | `text_dedup.process` |
| GET | `/tools/timestamp/` | `timestamp.index` |
| POST | `/tools/timestamp/process` | `timestamp.process` |
| GET | `/tools/unit-convert/` | `unit_convert.index` |
| POST | `/tools/unit-convert/process` | `unit_convert.process` |
| GET | `/tools/url-codec/` | `url_codec.index` |
| POST | `/tools/url-codec/process` | `url_codec.process` |
| GET | `/tools/uuid-gen/` | `uuid_gen.index` |
| POST | `/tools/uuid-gen/process` | `uuid_gen.process` |
| GET | `/tools/word-to-pdf/` | `word_to_pdf.index` |
| GET | `/tools/word-to-pdf/download/<filename>` | `word_to_pdf.download` |
| POST | `/tools/word-to-pdf/process` | `word_to_pdf.process` |
| GET | `/tools/zip-extractor/` | `legacy_invoice_printer_0.invoice_printer.index` |
| POST | `/tools/zip-extractor/analyze` | `legacy_invoice_printer_0.invoice_printer.analyze` |

## Next · 24 个 API 文件和 3 个非页面处理器

| 方法 | 路径模式 |
| --- | --- |
| GET | `/api/admin/dashboard` |
| PATCH | `/api/admin/images/[id]/moderation` |
| PATCH | `/api/admin/provider-models/[id]` |
| PATCH | `/api/admin/providers/[id]` |
| GET | `/api/admin/queue` |
| PATCH | `/api/admin/workflows/[id]` |
| POST | `/api/billing/checkout` |
| POST | `/api/billing/portal` |
| POST | `/api/billing/redeem` |
| GET | `/api/billing/summary` |
| GET | `/api/gallery/[slug]` |
| GET | `/api/gallery/facets` |
| GET | `/api/gallery` |
| GET | `/api/generation/workflows` |
| GET, DELETE | `/api/generations/[id]` |
| GET, POST | `/api/generations` |
| POST | `/api/images/[id]/download` |
| PUT, DELETE | `/api/images/[id]/favorite` |
| PUT, DELETE | `/api/images/[id]/like` |
| DELETE | `/api/images/[id]` |
| GET | `/api/me/favorites` |
| GET | `/api/me/images` |
| GET | `/api/me/session` |
| GET | `/api/tasks` |
| GET | `/login` |
| GET | `/logout` |
| GET | `/sitemap.xml` |
