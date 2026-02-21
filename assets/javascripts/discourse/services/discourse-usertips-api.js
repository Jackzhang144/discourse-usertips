import Service, { service } from "@ember/service";
import { isTesting } from "discourse/lib/environment";
import { i18n } from "discourse-i18n";

const RUNTIME_TIP_OFFSET = 20_000;
const TIP_ID_REGEX = /^[a-z0-9_]+$/;

function normalizeTip(definition = {}) {
  const id = definition.id?.toString()?.trim();

  if (!id) {
    throw new Error("Discourse User Tips: tip id is required");
  }

  if (!TIP_ID_REGEX.test(id)) {
    throw new Error(
      "Discourse User Tips: tip id must use lowercase letters, numbers, and underscores"
    );
  }

  return {
    id,
    title_key: definition.title_key,
    content_key: definition.content_key,
    priority: Number(definition.priority || 0),
    placement: definition.placement,
    trigger_selector: definition.trigger_selector,
    button_label_key: definition.button_label_key,
    show_skip_button: definition.show_skip_button ?? true,
    metadata: definition.metadata || {},
  };
}

export default class DiscourseUsertipsApiService extends Service {
  @service site;
  @service currentUser;

  _definitions = new Map();
  _tipCodes = new Map();
  _bootstrapped = false;

  bootstrapFromSite() {
    if (this._bootstrapped) {
      return;
    }

    const payload = this.site.discourse_usertips || {};

    (payload.tips || []).forEach((tip) => {
      const normalized = normalizeTip(tip);
      this._definitions.set(normalized.id, normalized);
    });

    Object.entries(payload.tip_map || {}).forEach(([id, code]) => {
      this._tipCodes.set(id, Number(code));
    });

    this._ensureTipCodes();
    this._bootstrapped = true;
  }

  register(definition) {
    this.bootstrapFromSite();

    const normalized = normalizeTip(definition);
    this._definitions.set(normalized.id, normalized);

    if (!this._tipCodes.has(normalized.id)) {
      this._tipCodes.set(normalized.id, this._nextTipCode());
    }

    return normalized;
  }

  get(id) {
    this.bootstrapFromSite();
    return this._definitions.get(id) || null;
  }

  list() {
    this.bootstrapFromSite();

    return [...this._definitions.values()].sort((a, b) => {
      if (a.priority === b.priority) {
        return a.id.localeCompare(b.id);
      }

      return b.priority - a.priority;
    });
  }

  codeFor(id) {
    this.bootstrapFromSite();

    if (!this._tipCodes.has(id)) {
      if (!isTesting()) {
        // eslint-disable-next-line no-console
        console.warn(i18n("discourse_usertips.warnings.unknown_tip", { tip_id: id }));
      }
      return null;
    }

    return this._tipCodes.get(id);
  }

  canRender(id) {
    if (!this.currentUser) {
      return false;
    }

    const tipCode = this.codeFor(id);
    if (!tipCode) {
      return false;
    }

    if (this.currentUser.user_option?.skip_new_user_tips) {
      return false;
    }

    const seenTips = this.currentUser.user_option?.seen_popups || [];

    return !seenTips.includes(-1) && !seenTips.includes(tipCode);
  }

  async markSeen(id) {
    if (!this.currentUser) {
      return;
    }

    if (this.currentUser.user_option?.skip_new_user_tips) {
      return;
    }

    const tipCode = this.codeFor(id);
    if (!tipCode) {
      return;
    }

    const seenTips = this.currentUser.user_option?.seen_popups || [];
    if (seenTips.includes(tipCode)) {
      return;
    }

    this.currentUser.set("user_option.seen_popups", [...seenTips, tipCode]);
    await this.currentUser.save(["seen_popups"]);
  }

  async skipAll() {
    if (!this.currentUser) {
      return;
    }

    this.currentUser.set("user_option.skip_new_user_tips", true);
    await this.currentUser.save(["skip_new_user_tips"]);
  }

  async reset() {
    if (!this.currentUser) {
      return;
    }

    this.currentUser.set("user_option.skip_new_user_tips", false);
    this.currentUser.set("user_option.seen_popups", null);
    await this.currentUser.save(["skip_new_user_tips", "seen_popups"]);
  }

  _ensureTipCodes() {
    this.list().forEach((tip) => {
      if (!this._tipCodes.has(tip.id)) {
        this._tipCodes.set(tip.id, this._nextTipCode());
      }
    });
  }

  _nextTipCode() {
    const usedCodes = new Set(this._tipCodes.values());
    let candidate = RUNTIME_TIP_OFFSET;

    while (usedCodes.has(candidate)) {
      candidate += 1;
    }

    return candidate;
  }
}
