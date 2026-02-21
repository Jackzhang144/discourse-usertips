import { getOwnerWithFallback } from "discourse/lib/get-owner";

function serviceFor(context) {
  const owner = getOwnerWithFallback(context);

  if (!owner) {
    throw new Error("Discourse User Tips: unable to resolve owner context");
  }

  return owner.lookup("service:discourse-usertips-api");
}

export function registerUserTip(context, definition) {
  return serviceFor(context).register(definition);
}

export function getUserTip(context, tipId) {
  return serviceFor(context).get(tipId);
}

export function getUserTips(context) {
  return serviceFor(context).list();
}

export function canRenderUserTip(context, tipId) {
  return serviceFor(context).canRender(tipId);
}

export function markUserTipSeen(context, tipId) {
  return serviceFor(context).markSeen(tipId);
}

export function skipAllUserTips(context) {
  return serviceFor(context).skipAll();
}

export function resetUserTips(context) {
  return serviceFor(context).reset();
}
