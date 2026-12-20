import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { UI } from '../js/ui.js';
import { NotificationManager } from '../js/ui/NotificationManager.js';
import { eventBus } from '../js/eventBus.js';
import { GAME_EVENTS } from '../js/constants.js';

describe('toasts and the fight start', () => {
    beforeEach(() => { document.body.innerHTML = ''; });

    it('clearToasts removes every toast', () => {
        const nm = new NotificationManager({}, null);
        nm.showToast('Nächster Zug!', 'success');
        nm.showToast('noch einer');
        expect(document.querySelectorAll('.toast').length).toBe(2);
        nm.clearToasts();
        expect(document.querySelectorAll('.toast').length).toBe(0);
    });

    describe('UI wiring', () => {
        let ui;
        afterEach(() => ui?.destroy?.());

        it('a starting fight clears "Nächster Zug!"', () => {
            ui = new UI();
            ui.showToast('Nächster Zug!', 'success');
            expect(document.querySelectorAll('.toast').length).toBe(1);
            eventBus.emit(GAME_EVENTS.COMBAT_STARTED, { enemies: [] });
            expect(document.querySelectorAll('.toast').length).toBe(0);
        });
    });
});
