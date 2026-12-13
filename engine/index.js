// Ọkàn Commons engine. Runs in Node (server/) and in the browser (demo/).

import { createDesk, ROLES, DEFAULT_RULES, localised } from './desk.js';
import { createConversation } from './conversation.js';
import { publicRegister } from './register.js';
import { createMemoryStore } from './memory-store.js';
import { LANGS, REVIEWED } from './i18n.js';

export function createOkan({ store, secret, rules, now } = {}) {
  const desk = createDesk(store, rules, now);
  const conversation = createConversation({ store, desk, secret, now });
  return {
    store,
    desk,
    handleMessage: conversation.handleMessage,
    register: () => publicRegister({ store, desk })
  };
}

export { createMemoryStore, ROLES, DEFAULT_RULES, LANGS, REVIEWED, localised };
