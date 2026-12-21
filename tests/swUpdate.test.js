import { describe, it, expect, vi } from 'vitest';
import { registerServiceWorker } from '../js/swUpdate.js';

function fakeEnv({ controller = null } = {}) {
    const swListeners = {};
    const reg = { update: vi.fn() };
    const sw = {
        controller,
        register: vi.fn(() => Promise.resolve(reg)),
        addEventListener: (type, fn) => { swListeners[type] = fn; },
    };
    const docListeners = {};
    const win = {
        location: { reload: vi.fn() },
        document: { readyState: 'complete', visibilityState: 'visible', addEventListener: (t, fn) => { docListeners[t] = fn; } },
        addEventListener: vi.fn(),
    };
    return { nav: { serviceWorker: sw }, win, sw, reg, swListeners, docListeners };
}

describe('registerServiceWorker', () => {
    it('does nothing without service worker support', () => {
        expect(registerServiceWorker({}, { addEventListener: vi.fn() })).toBe(false);
    });

    it('registers with the given url and scope', async () => {
        const e = fakeEnv();
        expect(registerServiceWorker(e.nav, e.win, '/mageknight/sw.js', '/mageknight/')).toBe(true);
        expect(e.sw.register).toHaveBeenCalledWith('/mageknight/sw.js', { scope: '/mageknight/' });
        await Promise.resolve(); await Promise.resolve();
        e.docListeners.visibilitychange();
        expect(e.reg.update).toHaveBeenCalled();
    });

    it('keeps a failed update check quiet (Pages 503 mid-deploy, offline)', async () => {
        const e = fakeEnv();
        const failed = Promise.reject(new Error('A bad HTTP response code (503)'));
        const caught = vi.spyOn(failed, 'catch');
        e.reg.update = vi.fn(() => failed);
        registerServiceWorker(e.nav, e.win, '/sw.js', '/');
        await Promise.resolve(); await Promise.resolve();
        e.docListeners.visibilitychange();
        expect(e.reg.update).toHaveBeenCalled();
        // The rejection is handled, so it never reaches the game log.
        expect(caught).toHaveBeenCalled();
        await failed.catch(() => {});
    });

    it('reloads once when a new version takes over an open page', () => {
        const e = fakeEnv({ controller: {} });
        registerServiceWorker(e.nav, e.win, '/sw.js', '/');
        e.swListeners.controllerchange();
        e.swListeners.controllerchange();
        expect(e.win.location.reload).toHaveBeenCalledTimes(1);
    });

    it('does not reload on the very first install, but on a later update', () => {
        const e = fakeEnv({ controller: null });
        registerServiceWorker(e.nav, e.win, '/sw.js', '/');
        e.swListeners.controllerchange();
        expect(e.win.location.reload).not.toHaveBeenCalled();
        e.swListeners.controllerchange();
        expect(e.win.location.reload).toHaveBeenCalledTimes(1);
    });

    it('waits for the load event when the page is still loading', () => {
        const e = fakeEnv();
        e.win.document.readyState = 'loading';
        registerServiceWorker(e.nav, e.win, '/sw.js', '/');
        expect(e.sw.register).not.toHaveBeenCalled();
        expect(e.win.addEventListener).toHaveBeenCalledWith('load', expect.any(Function));
    });
});
