import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { UI } from '../../js/ui.js';
import { TooltipManager } from '../../js/ui/TooltipManager.js';
import { animator } from '../../js/animator.js';
import { setLanguage } from '../../js/i18n/index.js';
import { store } from '../../js/store.js';
import { createSpy } from '../test-mocks.js';

// Mock animator to be synchronous for tests
animator.animate = (options) => {
    if (options.onUpdate) options.onUpdate(options.to);
    if (options.onComplete) options.onComplete();
};

describe('UI Coverage Final', () => {
    let ui;
    let tooltipManager;
    let mockGame;

    beforeEach(() => {
        setLanguage('de');
        document.body.innerHTML = `
            <div id="fame-value">0</div>
            <div id="reputation-value">0</div>
            <div id="hero-armor">0</div>
            <div id="hero-handlimit">0</div>
            <div id="hero-wounds">0</div>
            <div id="hero-name">Hero</div>
            <div id="movement-points">0</div>
            <div id="hand-cards"></div>
            <div id="mana-source"></div>
            <div id="game-log"></div>
            <div id="combat-panel" style="display: none"></div>
            <div id="combat-info"></div>
            <div id="combat-units"></div>
            <div id="hero-units"></div>
            <div id="play-area" style="display: none"></div>
            <div id="played-cards"></div>
            <div id="toast-container"></div>
            <div id="site-modal">
                <div id="site-modal-icon"></div>
                <div id="site-modal-title"></div>
                <div id="site-modal-description"></div>
                <div id="site-options"></div>
                <button id="site-close-btn"></button>
            </div>
            <div id="event-modal">
                <div id="event-title"></div>
                <div id="event-description"></div>
                <div id="event-options"></div>
                <button id="event-close"></button>
            </div>
        `;

        mockGame = {
            hero: {
                stats: { level: 1, xp: 0, reputation: 0, fame: 0 },
                inventory: [],
                getStats: () => ({ name: 'Hero', armor: 2, handLimit: 5, wounds: 0, fame: 0, reputation: 0 })
            },
            enemies: [],
            hexGrid: { getHex: () => ({ terrain: 'plains' }) },
            terrain: { getName: () => 'Plains', getDescription: () => 'Flat plains.' },
            movementMode: false,
            combat: null,
            addLog: createSpy('addLog'),
            render: createSpy('render'),
            render: createSpy('render'),
            tutorialManager: { start: createSpy('start') }
        };

        ui = new UI(mockGame);
        tooltipManager = new TooltipManager(mockGame);
    });

    afterEach(() => {
        if (store) store.clearListeners();
        document.body.innerHTML = '';
    });

    describe('TooltipManager Edge Cases', () => {
        it('should show terrain tooltip with movement costs', () => {
            const el = document.createElement('div');
            tooltipManager.showTerrainTooltip(el, 'forest', { day: 3, night: 5 });
            const tooltip = tooltipManager.tooltip;
            expect(tooltip.innerHTML).toContain('Wald');
            expect(tooltip.innerHTML).toContain('3');
        });

        it('should hide tooltip', () => {
            tooltipManager.tooltip.style.display = 'block';
            tooltipManager.hideTooltip();
            // hideTooltip has a 200ms timeout for display: none
            return new Promise(resolve => {
                setTimeout(() => {
                    expect(tooltipManager.tooltip.style.display).toBe('none');
                    resolve();
                }, 300);
            });
        });
    });

    describe('UIManager Interactions', () => {
        it('should update stats display correctly', () => {
            mockGame.hero.getStats = () => ({ name: 'Hero', level: 2, xp: 10, reputation: 1, fame: 5, armor: 3, handLimit: 6, wounds: 0 });
            ui.updateHeroStats(mockGame.hero);
            expect(document.getElementById('hero-name').textContent).toBe('Hero');
            expect(document.getElementById('fame-value').textContent).toBe('5');
        });

        it('should toggle play area visibility', () => {
            ui.showPlayArea();
            expect(ui.elements.playArea.style.display).toBe('flex');
            ui.hidePlayArea();
            expect(ui.elements.playArea.style.display).toBe('none');
        });

        it('should show notifications of different types', () => {
            const types = ['success', 'error', 'warning', 'combat'];
            types.forEach(type => {
                ui.showNotification('Test message', type);
            });
            expect(ui.notifications.toastContainer.children.length).toBe(4);
        });

        it('should highlight hex on canvas', () => {
            const mockHexGrid = { selectHex: createSpy('selectHex') };
            ui.highlightHex(mockHexGrid, 1, 2);
            expect(mockHexGrid.selectHex.calledWith(1, 2)).toBe(true);
        });

        it('should handle toast cleanup', (done) => {
            ui.showNotification('Cleanup test', 'info');
            const toast = ui.notifications.toastContainer.children[0];

            // Trigger timeout logic manually to avoid long wait
            setTimeout(() => {
                expect(toast.classList.contains('hiding')).toBe(true);
                toast.dispatchEvent(new Event('animationend'));
                expect(ui.notifications.toastContainer.children.length).toBe(0);
                done();
            }, 3500);
        }, 5000);
    });
});
