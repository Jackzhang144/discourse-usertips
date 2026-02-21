# AGENT.md

`discourse-usertips` 的 AI 协作说明。进入本仓库后应优先读取并遵循本文件。

## 1. 目标

本插件用于提供“用户提示流程 API”，当前重点是：

- 稳定的后端注册能力（Ruby Registry）
- 稳定的前端调用能力（Plugin API + Service API）
- 与 Discourse 现有 `skip_new_user_tips` / `seen_popups` 兼容

除非用户明确要求，不要直接把业务流程硬编码到插件核心 API。

## 2. 目录约定

- 插件入口：`plugin.rb`
- 后端核心：`lib/discourse_usertips/`
- 前端初始化：`assets/javascripts/discourse/initializers/`
- 前端服务：`assets/javascripts/discourse/services/`
- 前端轻封装：`assets/javascripts/discourse/lib/`
- 文档：`README.md`、`docs/API.md`
- 测试：`spec/`

新增文件优先放入以上目录，不要在根目录随意堆文件。

## 3. 代码规则

- 默认使用 ASCII。
- 新增代码保持与 Discourse 风格一致：
- Ruby: `# frozen_string_literal: true`，简洁方法，明确异常。
- JS: ES module，避免无意义注释，命名清晰。
- 所有可见文案使用 i18n key，不写死界面字符串。
- 对外 API 变更必须同步更新 `docs/API.md`。

## 4. API 扩展原则

- 向后兼容优先：新增字段可选，避免破坏已有调用。
- 数据契约优先：先定义结构，再改实现。
- 单向依赖：业务层依赖 API，API 不依赖具体业务流程。
- 对未知 tip 的处理应“安全失败”（返回 `null` / `false`，避免抛出致命错误）。

## 5. 测试与验证

至少完成以下检查（按可用性执行）：

1. Ruby 语法检查：
- `ruby -c plugin.rb`
- `ruby -c lib/discourse_usertips/registry.rb`

2. JS 语法检查：
- `node --check assets/javascripts/discourse/services/discourse-usertips-api.js`

3. RSpec（如果运行环境可用）：
- `bin/rspec spec/lib/discourse_usertips/registry_spec.rb`

如果工具链缺失（例如 bundler/eslint/lefthook），在最终说明里明确写出“未能执行的检查”和原因。

## 6. 提交要求

每次改动至少包含：

- 变更摘要（做了什么）
- 影响面（哪些 API/文件受影响）
- 验证结果（已执行/未执行）
- 后续建议（如有）

不要在未获用户明确指示时执行破坏性操作（如删除大量文件、重置历史）。

## 7. 文档同步规则

以下情况必须更新文档：

- 新增/删除/重命名 API 方法
- 修改参数、返回值、错误语义
- 修改兼容策略（如状态字段、tip code 分配策略）

至少更新：

- `docs/API.md`
- `README.md`（如果是用户可见能力变化）

## 8. 推荐工作流

1. 先读 `README.md` 与 `docs/API.md`。
2. 明确此次变更是“API 层”还是“业务层”。
3. 先补/改测试，再改实现（或至少同时改）。
4. 完成语法与测试验证。
5. 更新文档并输出变更说明。
