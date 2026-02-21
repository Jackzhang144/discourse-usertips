import { withPluginApi } from "discourse/lib/plugin-api";

export default {
  name: "discourse-usertips-api",

  initialize(container) {
    const userTipsApi = container.lookup("service:discourse-usertips-api");
    userTipsApi.bootstrapFromSite();

    withPluginApi("1.34.0", (api) => {
      api.registerUserTip = (definition) => userTipsApi.register(definition);
      api.getUserTip = (tipId) => userTipsApi.get(tipId);
      api.getUserTips = () => userTipsApi.list();
      api.canRenderUserTip = (tipId) => userTipsApi.canRender(tipId);
      api.markUserTipSeen = (tipId) => userTipsApi.markSeen(tipId);
      api.skipAllUserTips = () => userTipsApi.skipAll();
      api.resetUserTips = () => userTipsApi.reset();
    });
  },
};
