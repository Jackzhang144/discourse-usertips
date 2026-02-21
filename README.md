# discourse-usertips

`discourse-usertips` 是一个用于构建“可配置用户提示流程”的 Discourse 插件。

它把用户提示相关能力封装成统一 API，便于你按论坛场景重写提示流程，而不是继续分散在各个组件里硬编码。

## 功能概览

- 提供后端 Ruby 注册 API：在插件启动阶段注册 tip 定义。
- 提供统一站点负载：通过 `site.discourse_usertips` 下发 tip 定义与 tip code 映射。
- 提供前端 service API：统一判断是否显示、记录已看、跳过全部、重置状态。
- 提供前端 plugin API：第三方插件可通过 `api.registerUserTip` 等方法接入。

## 目录结构

- `plugin.rb`
- `config/settings.yml`
- `config/locales/*`
- `lib/discourse_usertips/*`
- `assets/javascripts/discourse/initializers/*`
- `assets/javascripts/discourse/services/*`
- `assets/javascripts/discourse/lib/*`
- `docs/API.md`

## 快速示例

### 后端注册 tip

```ruby
register_user_tip(
  :composer_first_post,
  title_key: "js.discourse_usertips.composer_first_post.title",
  content_key: "js.discourse_usertips.composer_first_post.content",
  priority: 1200,
  placement: "bottom",
  trigger_selector: ".composer-fields"
)
```

### 前端注册与读取

```js
withPluginApi("1.34.0", (api) => {
  api.registerUserTip({
    id: "composer_first_post",
    title_key: "discourse_usertips.composer_first_post.title",
    content_key: "discourse_usertips.composer_first_post.content",
    priority: 1200,
  });

  const tip = api.getUserTip("composer_first_post");
  const allTips = api.getUserTips();
});
```

## 详细文档

完整 API 文档见：[`docs/API.md`](./docs/API.md)

## 说明

- 当前状态存储复用 Discourse 现有 `skip_new_user_tips` 与 `seen_popups`。
- `tip_map` 的 code 基于 `tip_id` 稳定计算，不受 tip 优先级或注册顺序影响。
- 若 tip 未注册，前端会返回 `null` 并在非测试环境输出警告日志。
