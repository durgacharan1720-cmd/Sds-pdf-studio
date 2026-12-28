/* === SDS PDF Studio v9.0-r1 — core/cmd-bus.js ===
 * Unified Pub/Sub Event Bus (SDSBus) + Command Registry (SDSCmd) with lazy module dispatch.
 */
(function () {
  'use strict';
  if (window.SDSBus && window.SDSCmd) return;

  const listeners = new Map();
  const SDSBus = {
    on(event, fn) {
      if (typeof fn !== 'function') return () => {};
      let set = listeners.get(event);
      if (!set) { set = new Set(); listeners.set(event, set); }
      set.add(fn);
      return () => set.delete(fn);
    },
    once(event, fn) {
      const off = this.on(event, (payload) => { off(); fn(payload); });
      return off;
    },
    off(event, fn) {
      const set = listeners.get(event);
      if (set) set.delete(fn);
    },
    emit(event, payload) {
      const set = listeners.get(event);
      if (!set || !set.size) return;
      for (const fn of Array.from(set)) {
        try { fn(payload); } catch (err) { console.warn('[SDSBus]', event, err); }
      }
    }
  };

  const registry = new Map();
  window.__sdsExtraCommands = window.__sdsExtraCommands || [];

  const SDSCmd = {
    register(cmd, maybeDef) {
      if (typeof cmd === 'string') {
        if (typeof maybeDef === 'function') {
          cmd = { id: cmd, label: cmd, run: maybeDef };
        } else if (maybeDef && typeof maybeDef === 'object') {
          cmd = Object.assign({ id: cmd }, maybeDef, { label: maybeDef.label || maybeDef.title || cmd });
        } else {
          return;
        }
      }
      if (!cmd || !cmd.id) return;
      if (Array.isArray(cmd.keywords)) cmd.keywords = cmd.keywords.join(' ');
      if (!cmd.label && cmd.title) cmd.label = cmd.title;
      registry.set(cmd.id, cmd);
      // Mirror into legacy Ctrl+K palette array without duplicates
      if (!window.__sdsExtraCommands.some((c) => c && (c.id === cmd.id || c.label === cmd.label))) {
        const exec = () => SDSCmd.run(cmd.id);
        window.__sdsExtraCommands.push({
          id: cmd.id,
          label: cmd.label || cmd.id,
          category: cmd.category || 'Studio',
          keywords: cmd.keywords || '',
          run: exec,
          action: exec
        });
      }
      SDSBus.emit('cmd:registered', cmd);
    },
    registerMany(list) {
      if (Array.isArray(list)) list.forEach((c) => this.register(c));
    },
    list(query) {
      const q = (query || '').trim().toLowerCase();
      const items = Array.from(registry.values());
      if (!q) return items;
      return items.filter((c) =>
        (c.label || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.keywords || '').toLowerCase().includes(q)
      );
    },
    async run(id, ctx) {
      let cmd = registry.get(id);
      if (!cmd) return false;
      if (cmd.module && window.SDSModules) {
        await window.SDSModules.ensure(cmd.module);
        cmd = registry.get(id) || cmd;
      }
      if (typeof cmd.run === 'function') {
        return await cmd.run(ctx);
      }
      if (typeof cmd.action === 'function') {
        return await cmd.action(ctx);
      }
      return false;
    }
  };

  window.SDSBus = SDSBus;
  window.SDSCmd = SDSCmd;
})();
