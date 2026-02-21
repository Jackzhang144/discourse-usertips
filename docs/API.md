# discourse-usertips API 文档

本文档描述 `discourse-usertips` 当前实现的完整 API。

## 1. 目标与边界

### 1.1 目标

- 统一定义用户提示（tip）元数据。
- 统一管理前端显示判定与用户状态写入。
- 为后续“论坛定制化提示流程编排”提供稳定底座。

### 1.2 当前边界

- 仅提供 API 与基础存储语义，不包含流程引擎（如状态机/分流策略）。
- 用户状态复用 Discourse 内置字段：
- `user_option.skip_new_user_tips`
- `user_option.seen_popups`

## 2. 数据模型

### 2.1 tip 定义结构

```json
{
  "id": "composer_first_post",
  "title_key": "js.discourse_usertips.composer_first_post.title",
  "content_key": "js.discourse_usertips.composer_first_post.content",
  "priority": 1200,
  "placement": "bottom",
  "trigger_selector": ".composer-fields",
  "button_label_key": "js.user_tips.button",
  "show_skip_button": true,
  "metadata": {
    "group": "composer"
  }
}
```

字段说明：

- `id`：tip 唯一标识，只允许 `a-z0-9_`。
- `title_key`：标题 i18n key。
- `content_key`：内容 i18n key。
- `priority`：优先级（越大越靠前）。
- `placement`：UI 弹层位置（由消费方解释）。
- `trigger_selector`：触发器选择器（由消费方解释）。
- `button_label_key`：按钮 i18n key（可选）。
- `show_skip_button`：是否展示“跳过”按钮（默认 `true`）。
- `metadata`：业务扩展字段（对象）。

### 2.2 site 负载结构

插件开启时，`site` 中会包含：

```json
{
  "discourse_usertips": {
    "tips": ["...tip definitions..."],
    "tip_map": {
      "composer_first_post": 842237532
    },
    "version": 2
  }
}
```

说明：

- `tips`：注册后的 tip 列表（按优先级排序）。
- `tip_map`：`tip_id => numeric_code` 映射，用于 `seen_popups` 兼容。
- `version`：注册表版本，注册/覆盖 tip 时递增。

## 3. 后端 API（Ruby）

### 3.1 `register_user_tip`

位置：`plugin.rb` 中扩展 `Plugin::Instance`。

签名：

```ruby
register_user_tip(id, **options)
```

参数：

- `id`（必填）：symbol 或 string。
- `title_key`（必填）：string。
- `content_key`（必填）：string。
- `priority`（可选，默认 `0`）：integer。
- `placement`（可选）：string。
- `trigger_selector`（可选）：string。
- `button_label_key`（可选）：string。
- `show_skip_button`（可选，默认 `true`）：boolean。
- `metadata`（可选，默认 `{}`）：Hash。

返回：

- 返回规范化后的 tip definition Hash。

异常：

- `ArgumentError`：
- `id` 为空。
- `id` 不符合格式（必须 `a-z0-9_`）。
- `metadata` 不是 Hash。
- 发生 tip code 冲突（不同 `id` 命中同一 code）。

示例：

```ruby
register_user_tip(
  :topic_footer_follow_tip,
  title_key: "js.discourse_usertips.topic_footer_follow_tip.title",
  content_key: "js.discourse_usertips.topic_footer_follow_tip.content",
  priority: 900,
  placement: "top",
  trigger_selector: ".topic-footer-main-buttons",
  metadata: { group: "topic", experiment: "tips_v2_a" }
)
```

### 3.2 `DiscourseUserTips::Registry`

位置：`lib/discourse_usertips/registry.rb`

公共类方法：

1. `register(...)`
- 用于注册或覆盖 tip。
- 覆盖同名 tip 时，`version` 递增。

2. `tips`
- 返回排序后的 tip 数组。
- 排序规则：`priority` 降序，`id` 升序。

3. `tip_map`
- 返回 `id => numeric_code` 映射。
- code 由 `tip_id` 稳定计算，默认范围为 `10000..2147483647`。
- 同一个 `tip_id` 在优先级变更或注册顺序变化后，code 仍保持不变。

4. `version`
- 返回当前注册表版本。

5. `clear!`
- 清空注册表并将版本重置为 `1`。
- 主要用于测试。

## 4. 前端 API（Plugin API）

位置：`assets/javascripts/discourse/initializers/discourse-usertips-api.js`

通过 `withPluginApi((api) => { ... })` 可用。
若目标方法名已被其他插件占用，插件会保留已有实现并输出警告，不会覆盖。

### 4.1 `api.registerUserTip(definition)`

- 功能：注册或覆盖一个 tip（运行时）。
- 参数：`definition`（同数据模型）。
- 返回：规范化后的 tip 对象。
- 异常：`definition.id` 缺失或格式非法（必须 `a-z0-9_`）时抛错。

### 4.2 `api.getUserTip(tipId)`

- 功能：按 `id` 获取 tip。
- 返回：tip 对象或 `null`。

### 4.3 `api.getUserTips()`

- 功能：获取全部 tip 列表（已排序）。
- 返回：tip 数组。

### 4.4 `api.canRenderUserTip(tipId)`

- 功能：判断当前用户是否可见该 tip。
- 返回：boolean。
- 判定条件：
- 用户已登录。
- tip 已注册且存在 code。
- `skip_new_user_tips` 不是 `true`。
- `seen_popups` 不包含 `-1`，且不包含该 tip code。

### 4.5 `api.markUserTipSeen(tipId)`

- 功能：将 tip 标记为已看。
- 返回：`Promise<void>`。
- 行为：在 `skip_new_user_tips` 不为 `true` 时，写入 `currentUser.user_option.seen_popups` 并保存。

### 4.6 `api.skipAllUserTips()`

- 功能：跳过全部提示。
- 返回：`Promise<void>`。
- 行为：将 `skip_new_user_tips` 设为 `true` 并保存。

### 4.7 `api.resetUserTips()`

- 功能：重置提示状态。
- 返回：`Promise<void>`。
- 行为：
- `skip_new_user_tips = false`
- `seen_popups = null`

## 5. 前端 Service API

Service 名称：`service:discourse-usertips-api`  
位置：`assets/javascripts/discourse/services/discourse-usertips-api.js`

方法与 Plugin API 基本一一对应，额外包含：

1. `bootstrapFromSite()`
- 从 `site.discourse_usertips` 初始化本地缓存。
- 幂等：只初始化一次。

2. `codeFor(id)`
- 返回 tip 对应 numeric code。
- 未注册时返回 `null` 并在非测试环境输出警告。

## 6. 轻量函数封装 API

位置：`assets/javascripts/discourse/lib/discourse-usertips-api.js`

导出函数：

- `registerUserTip(context, definition)`
- `getUserTip(context, tipId)`
- `getUserTips(context)`
- `canRenderUserTip(context, tipId)`
- `markUserTipSeen(context, tipId)`
- `skipAllUserTips(context)`
- `resetUserTips(context)`

说明：

- 这些函数会通过 `getOwnerWithFallback(context)` 解析 service。
- 若无法解析 owner，会抛错：`Discourse User Tips: unable to resolve owner context`。

## 7. 兼容与行为说明

1. 与 Discourse 现有提示系统兼容
- 复用 `skip_new_user_tips` / `seen_popups`，可与现有偏好页按钮共存。

2. tip code 生成策略
- 后端 `tip_map` 基于 `tip_id` 稳定计算，避免因优先级或注册顺序变化导致 code 漂移。
- 前端运行时动态注册的 tip 若无后端 code，会从 `20000` 起顺延并自动避让已有 code。

3. 未知 tip 处理
- `canRender` 返回 `false`。
- `markSeen`、`skipAll`、`reset` 对无登录用户是 no-op。
- `markSeen` 在 `skip_new_user_tips = true` 时是 no-op。

4. 内置 demo tip
- 插件内置 `demo_basic_tip` 用于最小联调测试。
- 当 `discourse_usertips_demo_enabled = false` 时，`site.discourse_usertips` 不会下发该 demo tip。
- 当 `discourse_usertips_demo_enabled = true` 时，前端会显示 demo 测试按钮用于快速验证 API 行为。

## 8. 使用建议

1. 建议把“业务提示定义”放在各业务插件启动阶段用 `register_user_tip` 注册。
2. 建议把“展示触发时机”放在前端业务组件中，通过 `canRenderUserTip` 判定。
3. 建议用 `metadata` 携带业务分组、实验桶、策略标签，避免硬编码到组件。

## 9. 未来可扩展方向

1. 增加流程编排层（状态机/规则引擎）。
2. 增加服务端受众条件（TL、分组、设备、语言）。
3. 增加后台可视化管理（启停、排序、实验开关）。
4. 增加独立状态存储（避免与 `seen_popups` 共用）。
