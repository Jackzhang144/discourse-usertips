import { i18n } from "discourse-i18n";

const DEMO_TIP_ID = "demo_basic_tip";
const DEMO_CONTROLS_ID = "discourse-usertips-demo-controls";

function buildButton(label) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.style.padding = "6px 10px";
  button.style.border = "1px solid #9ca3af";
  button.style.borderRadius = "6px";
  button.style.background = "#ffffff";
  button.style.cursor = "pointer";
  button.style.fontSize = "12px";
  return button;
}

function ensureDemoControls(userTipsApi) {
  if (document.getElementById(DEMO_CONTROLS_ID)) {
    return;
  }

  const container = document.createElement("div");
  container.id = DEMO_CONTROLS_ID;
  container.style.position = "fixed";
  container.style.right = "12px";
  container.style.bottom = "12px";
  container.style.zIndex = "1000";
  container.style.display = "flex";
  container.style.gap = "8px";
  container.style.padding = "8px";
  container.style.background = "#f3f4f6";
  container.style.border = "1px solid #d1d5db";
  container.style.borderRadius = "8px";
  container.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.12)";

  const runButton = buildButton(i18n("discourse_usertips.demo.run_button"));
  runButton.addEventListener("click", async () => {
    const before = userTipsApi.canRender(DEMO_TIP_ID);
    await userTipsApi.markSeen(DEMO_TIP_ID);
    const after = userTipsApi.canRender(DEMO_TIP_ID);
    window.alert(
      i18n("discourse_usertips.demo.run_result", {
        tip_id: DEMO_TIP_ID,
        before,
        after,
      })
    );
  });

  const resetButton = buildButton(i18n("discourse_usertips.demo.reset_button"));
  resetButton.addEventListener("click", async () => {
    await userTipsApi.reset();
    window.alert(
      i18n("discourse_usertips.demo.reset_result", {
        tip_id: DEMO_TIP_ID,
      })
    );
  });

  container.append(runButton, resetButton);
  document.body.appendChild(container);
}

export default {
  name: "discourse-usertips-demo",

  initialize(container) {
    const userTipsApi = container.lookup("service:discourse-usertips-api");
    userTipsApi.bootstrapFromSite();

    if (!userTipsApi.get(DEMO_TIP_ID)) {
      return;
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => ensureDemoControls(userTipsApi), {
        once: true,
      });
      return;
    }

    ensureDemoControls(userTipsApi);
  },
};
