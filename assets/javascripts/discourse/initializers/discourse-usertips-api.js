import { apiInitializer } from "discourse/lib/api";
import { isTesting } from "discourse/lib/environment";
import { i18n } from "discourse-i18n";

function registerApiMethod(api, name, method) {
  if (api[name] && !api[name]._discourseUserTipsApiMethod) {
    if (!isTesting()) {
      // eslint-disable-next-line no-console
      console.warn(i18n("discourse_usertips.warnings.plugin_api_conflict", { method_name: name }));
    }
    return;
  }

  method._discourseUserTipsApiMethod = true;
  api[name] = method;
}

export default apiInitializer((api) => {
  const userTipsApi = api.container.lookup("service:discourse-usertips-api");
  userTipsApi.bootstrapFromSite();

  const methods = {
    registerUserTip: (definition) => userTipsApi.register(definition),
    getUserTip: (tipId) => userTipsApi.get(tipId),
    getUserTips: () => userTipsApi.list(),
    canRenderUserTip: (tipId) => userTipsApi.canRender(tipId),
    markUserTipSeen: (tipId) => userTipsApi.markSeen(tipId),
    skipAllUserTips: () => userTipsApi.skipAll(),
    resetUserTips: () => userTipsApi.reset(),
  };

  Object.entries(methods).forEach(([name, method]) => {
    registerApiMethod(api, name, method);
  });
});
