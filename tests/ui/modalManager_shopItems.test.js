// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ModalManager } from '../../js/ui/ModalManager.js';

/**
 * Shop/recruit entries in site modals (e.g. village unit recruitment) were
 * clickable <div class="shop-item"> elements: no keyboard focus, no
 * Enter/Space activation, no button semantics, and no visual affordance
 * that they are clickable at all. They must be real <button> elements.
 */
function buildElements() {
    const make = (id) => {
        const el = document.createElement('div');
        el.id = id;
        document.body.appendChild(el);
        return el;
    };
    return {
        siteModal: make('siteModal'),
        siteModalIcon: make('siteModalIcon'),
        siteModalTitle: make('siteModalTitle'),
        siteModalDescription: make('siteModalDescription'),
        siteOptions: make('siteOptions'),
        levelUpModal: make('levelUpModal'),
        newLevelDisplay: make('newLevelDisplay'),
        skillChoices: make('skillChoices'),
        cardChoices: make('cardChoices'),
        confirmLevelUpBtn: make('confirmLevelUpBtn')
    };
}

describe('ModalManager shop items are real buttons', () => {
    let elements;
    let mgr;

    beforeEach(() => {
        document.body.innerHTML = '';
        elements = buildElements();
        const ui = {
            game: { sound: { click: vi.fn() } },
            showNotification: vi.fn(),
            showToast: vi.fn()
        };
        mgr = new ModalManager(elements, ui);
    });

    function showVillage(recruitAction, recruitEnabled = true) {
        mgr.showSiteModal({
            name: 'Dorf',
            icon: '🏘️',
            color: '#a3e635',
            description: 'Ein ruhiges Dorf.',
            options: [
                { id: 'heal', label: 'Heilen (3 Einfluss/Wunde)', enabled: true, action: () => ({ success: false, message: 'nope' }) },
                {
                    id: 'recruit',
                    label: 'Einheiten rekrutieren',
                    subItems: [
                        {
                            type: 'unit',
                            id: 'recruit_farmer',
                            enabled: recruitEnabled,
                            reason: 'Nicht genug Einfluss',
                            cost: 3,
                            data: { icon: '👨‍🌾', name: 'Bauern', armor: 3 },
                            action: recruitAction
                        }
                    ]
                }
            ]
        });
    }

    it('renders enabled recruit entries as focusable buttons that run on click', () => {
        const action = vi.fn(() => ({ success: true, message: 'Bauern rekrutiert!' }));
        showVillage(action);

        const item = elements.siteOptions.querySelector('.shop-item');
        expect(item).not.toBeNull();
        expect(item.tagName).toBe('BUTTON');
        expect(item.disabled ?? false).toBe(false);

        item.focus();
        expect(document.activeElement).toBe(item);

        item.click();
        expect(action).toHaveBeenCalledTimes(1);
    });

    it('renders disabled recruit entries as disabled buttons that do not run', () => {
        const action = vi.fn(() => ({ success: true, message: 'should not happen' }));
        showVillage(action, false);

        const item = elements.siteOptions.querySelector('.shop-item');
        expect(item).not.toBeNull();
        expect(item.tagName).toBe('BUTTON');
        expect(item.disabled).toBe(true);
        expect(item.classList.contains('shop-item--disabled')).toBe(true);

        item.click();
        expect(action).not.toHaveBeenCalled();
    });
});
