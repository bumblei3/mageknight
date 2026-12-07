// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ModalManager } from '../../js/ui/ModalManager.js';

/**
 * Level-up selection must be keyboard-operable: skill choices were plain
 * clickable divs (no focus, no Enter/Space) and card choices had no
 * tabindex/role/keydown selection, so keyboard users could never enable
 * the confirm button and were stuck in the modal.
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

const skill = (id, name) => ({ id, name, icon: '✨', description: `${name} desc` });
const card = (id, name) => ({ id, name, type: 'action', color: 'red', basicEffect: { attack: 2 } });

describe('ModalManager level-up keyboard selection', () => {
    let elements;
    let mgr;

    beforeEach(() => {
        document.body.innerHTML = '';
        elements = buildElements();
        const ui = {
            game: { sound: { click: vi.fn(), levelUp: vi.fn() } },
            showNotification: vi.fn(),
            showToast: vi.fn(),
            createCardElement: (c) => {
                const el = document.createElement('div');
                el.className = 'mk-card';
                el.textContent = c.name;
                return el;
            }
        };
        mgr = new ModalManager(elements, ui);
    });

    it('renders skill choices as focusable buttons', () => {
        mgr.showLevelUpModal(2, { skills: [skill('s1', 'Flug')], cards: [card('c1', 'Fireball')] }, vi.fn());

        const skillEl = elements.skillChoices.querySelector('.skill-choice');
        expect(skillEl).not.toBeNull();
        expect(skillEl.tagName).toBe('BUTTON');

        skillEl.focus();
        expect(document.activeElement).toBe(skillEl);
    });

    it('card choices are keyboard-selectable and enable confirm with a skill', () => {
        const onConfirm = vi.fn();
        const s = skill('s1', 'Flug');
        const c = card('c1', 'Fireball');
        mgr.showLevelUpModal(2, { skills: [s], cards: [c] }, onConfirm);

        const skillEl = elements.skillChoices.querySelector('.skill-choice');
        skillEl.click(); // native button activation (Enter/Space in browsers)

        const cardEl = elements.cardChoices.querySelector('.card-choice');
        expect(cardEl.getAttribute('tabindex')).toBe('0');
        expect(cardEl.getAttribute('role')).toBe('button');

        cardEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        expect(cardEl.classList.contains('selected')).toBe(true);
        expect(elements.confirmLevelUpBtn.disabled).toBe(false);

        elements.confirmLevelUpBtn.click();
        expect(onConfirm).toHaveBeenCalledWith({ skill: s, card: c });
    });
});
