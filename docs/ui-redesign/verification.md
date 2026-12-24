# 原有测试与构建命令

对应[准备基线](README.md)的命令索引。下列业务命令本阶段未执行。以 [CI 工作流](../../.github/workflows/ci.yml)、[根 README](../../README.md) 和[贡献指南](../../CONTRIBUTING.md)为依据。使用已备好依赖的隔离环境，CI 使用 Python 3.12 和 Node.js 22.18.0。不要加载生产凭据或连接业务库。

## 主站 · 仓库根目录

Flask 使用 Jinja 和静态资源，根目录没有独立的 npm 构建步骤。冒烟脚本会写入本地测试报告，完整单测按 CI 使用内存 SQLite、`VERCEL=1` 和测试专用配置。

```bash
python tests/run_tests.py
python -m pip check
python -m unittest discover --start-directory tests --top-level-directory . --pattern "test_*.py"
```

Windows 冒烟入口为 `py -3 tests\run_tests.py`。贡献指南的简写为 `python -m unittest discover -s tests -p "test_*.py"`。POSIX 文件权限回归以 Linux 上的执行结果为准。

## Gallery · `apps/gallery-web`

[脚本定义](../../apps/gallery-web/package.json)。先构建再运行隔离会话测试，成功标志为 `SESSION_FLOWS_OK`。构建只生成本地包，不发布。

```bash
npm run lint
npm test
npm run build
npm run test:session-flows
npm audit --omit=dev --audit-level=high
```

可单独运行 `npm run test:seo`、`npm run test:bridge` 和 `npm run test:admin-links`。完整 `npm test` 已包含这些测试。审计需要访问包注册表。

## 生成服务 · `services/generation-service`

[脚本定义](../../services/generation-service/package.json)。CI 使用类型检查和契约测试，没有独立 `build` 脚本。

```bash
npm run typecheck
npm test
npm audit --omit=dev --audit-level=high
```

## PostgreSQL 集成测试 · 仅隔离环境

由 CI 建立一次性数据库。以下命令会涉及测试数据写入和迁移演练，不可直接在现有业务数据库运行。

**移动端和统一认证**在仓库根目录执行。按 `mobile-postgres` 作业准备 PostgreSQL 16 和专用的 `MOBILE_TEST_DATABASE_URL`、`AUTH_TEST_DATABASE_URL`。

```bash
python scripts/ops/auth_ci_tests.py tests.test_mobile_postgres
python scripts/ops/auth_ci_tests.py tests.test_auth_identity_phase1 tests.test_auth_identity_postgres
python scripts/ops/auth_ci_tests.py tests.test_auth_service_phase2 tests.test_auth_service_postgres
python scripts/ops/auth_ci_tests.py tests.test_auth_release tests.test_auth_release_postgres
python scripts/ops/auth_ci_tests.py tests.test_registration_migration tests.test_verified_registration tests.test_verified_registration_postgres
```

**生成服务**在 `services/generation-service` 执行。按 `postgres-integration` 作业准备 PostgreSQL 18、各阶段测试连接、兼容用户表和全量测试迁移。

```bash
npm run test:phase6:pg
npm run test:phase7:pg
npm run test:phase8:pg
npm run test:phase9:pg
npm run test:phase10:pg
npm run test:phase13:pg
```

后续记录每组退出码、失败及跳过项、构建结果与实际运行环境。退出码为 0 后仍需核查跳过项，并单独完成[功能验收](feature-checklist.md)。本地建分支不会触发上述 CI。
