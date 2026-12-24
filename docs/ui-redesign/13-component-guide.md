# MAVIS 2.0 组件与新增功能指南

沿用 [Precision Tech 定稿](06-design-system.md) 和 [决策记录](decisions.md)。品牌为 MAVIS AI TOOLBOX，定位为 Your Intelligent Workspace。先确认功能入口和用户要完成的动作，再选择现有组件。保持中文文案直接、标题层级清晰、主操作唯一。

## 主站复用路径

1. 普通页面继承 `templates/base.html`。主题初始化、导航、弹窗与图标位于 `templates/workspace/`。保留可折叠侧栏、顶部栏、移动导航、系统主题和键盘焦点恢复。禁止套第二套导航。
2. 工具注册使用 `tools_config.yaml` 和现有蓝图机制。检查 ID、路由、别名、分类、启停与权限。沿用 `templates/tools_base.html` 的 tool、remaining、body_template 和 tool_js_list。正文放在 `templates/tools/<id>/_body.html`。首页、搜索和同类链接只读服务端可见目录。
3. 样式优先使用 `static/css/mavis.css` 的 --mv-page、--mv-surface、--mv-ink、--mv-muted、--mv-line、--mv-accent、--mv-button、--mv-onbutton、--mv-font、--mv-mono、--mv-r-field 和 --mv-speed。工具样式限定在 .mv-tool-page，业务表格参照 tool-business.css。不要覆盖全局元素选择器或写死深浅主题颜色。
4. 在 workspace/icons.html 映射已有线性图标。短描述可在 workspace/components.html 的 summaries 中维护，保留注册表完整描述供搜索。工具卡用 tool_card(item)，不复制卡片 HTML。

## Jinja 调用示例

以下为独立片段。按钮动作需要绑定对应处理器，弹窗 ID 在页面内必须唯一。

```jinja
{% import 'workspace/components.html' as ui with context %}
{{ ui.control('刷新', 'refresh', 'refresh') }}
{% call ui.dialog('tool-help', '使用说明') %}
  <p>选择文件并确认参数后再提交。</p>
{% endcall %}
{{ ui.empty('尚未选择文件') }}
{{ ui.message('文件格式不受支持，请重新选择。', true) }}
```

空态与错误提示按真实状态互斥显示。输入框与选择框必须有可关联的标签。不要只靠颜色表达失败、选中或禁用状态。状态提示应能被读屏软件发现。

| 场景 | 复用方式 | 验证重点 |
|---|---|---|
| 文件 | 参照 [PDF 拆分](../../templates/tools/pdf_split/_body.html)，从 tools/_files.html 带上下文导入 upload、result | 保留原字段名、accept、multiple、CSRF、data-async 和响应 MIME。result 放在表单后。现有脚本按单表单 ID 工作，勿在同页重复实例化 |
| 编辑 | 参照 [JSON](../../templates/tools/json_formatter/_body.html)，用 tools/_editor.html 的 editors 调用块、copy 和 clear | copy 指向实际输出 ID。检查空输入、复制权限拒绝、键盘、结果清空和错误恢复 |
| 业务 | 参照 [FCST](../../templates/tools/fcst_merge/_body.html) 与共享表格样式 | 筛选后重查分页，空态不显示虚假页码，横向滚动限制在表格内。保持组织隔离、并发冲突提示、打印与导出 |
| Gallery | 遵守 [子项目规则](../../apps/gallery-web/AGENTS.md)，复用现有 Next 布局、组件和 mavis.css | 通过现有服务端桥接访问身份、生成与积分。保留 CSP、公开与私有缓存边界、登录回跳和任务幂等。不得直接调用供应商 |

## 交付检查

- 打开、切换主题、返回分类、选择文件和查看示例均不得产生计费请求。页面展示真实余额，不在客户端推算扣费。上传和下载必须复核 Session 绑定与越权拒绝。
- 桌面 1440×900、手机 390×844 双主题，补测 320、768 和大屏、200% 文字、减少动效、键盘焦点及系统主题变化。保留表单输入和已选文件。截图使用隔离身份和合成材料。
- 依照 [验证命令](verification.md)运行所属模块及受影响的跨模块测试。更新页面清单、保护矩阵、变更说明与回退方法。新增公共模式先补设计规范和用例。未经单独评审不得增加运行时依赖、改 API 或调整数据库。
