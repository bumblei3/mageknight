/**
 * Accessibility Manager — WCAG 2.1 AA Compliance
 * 
 * Features:
 * - Colorblind palettes (Protanopia, Deuteranopia, Tritanopia, Monochrome)
 * - Screen reader announcements (ARIA live regions)
 * - Keyboard navigation enhancement
 * - Focus management
 * - High contrast mode
 * - Reduced motion support
 */

export interface AccessibilitySettings {
    colorblindMode: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'monochrome';
    highContrast: boolean;
    reducedMotion: boolean;
    screenReader: boolean;
    largeText: boolean;
}

const DEFAULT_SETTINGS: AccessibilitySettings = {
    colorblindMode: 'none',
    highContrast: false,
    reducedMotion: false,
    screenReader: false,
    largeText: false,
};

export class AccessibilityManager {
    private settings: AccessibilitySettings;
    private liveRegion: HTMLElement | null = null;
    private announcer: HTMLElement | null = null;

    constructor() {
        this.settings = { ...DEFAULT_SETTINGS };
        this.loadSettings();
    }

    /**
     * Initialize accessibility features
     */
    init(): void {
        this.createLiveRegion();
        this.applySettings();
    }

    /**
     * Create ARIA live region for screen reader announcements
     */
    private createLiveRegion(): void {
        if (this.liveRegion) return;

        this.liveRegion = document.createElement('div');
        this.liveRegion.id = 'aria-live-region';
        this.liveRegion.setAttribute('aria-live', 'polite');
        this.liveRegion.setAttribute('aria-atomic', 'true');
        this.liveRegion.className = 'sr-only';
        this.liveRegion.style.cssText = `
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            white-space: nowrap;
            border: 0;
        `;
        document.body.appendChild(this.liveRegion);

        // Create assertive announcer for urgent messages
        this.announcer = document.createElement('div');
        this.announcer.id = 'aria-assertive-region';
        this.announcer.setAttribute('aria-live', 'assertive');
        this.announcer.setAttribute('aria-atomic', 'true');
        this.announcer.className = 'sr-only';
        this.announcer.style.cssText = this.liveRegion.style.cssText;
        document.body.appendChild(this.announcer);
    }

    /**
     * Announce message to screen readers
     */
    announce(message: string, urgent = false): void {
        const region = urgent ? this.announcer : this.liveRegion;
        if (!region) return;

        // Clear and set to ensure announcement triggers
        region.textContent = '';
        requestAnimationFrame(() => {
            region.textContent = message;
        });
    }

    /**
     * Update a setting and apply
     */
    setSetting<K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]): void {
        this.settings[key] = value;
        this.saveSettings();
        this.applySettings();
    }

    /**
     * Apply all accessibility settings to the DOM
     */
    private applySettings(): void {
        const root = document.documentElement;

        // Colorblind mode
        root.dataset.colorblind = this.settings.colorblindMode;

        // High contrast
        root.dataset.highContrast = this.settings.highContrast ? 'true' : 'false';

        // Reduced motion
        if (this.settings.reducedMotion) {
            root.style.setProperty('--animation-duration', '0.01ms');
        } else if (root.style.removeProperty) {
            root.style.removeProperty('--animation-duration');
        }

        // Large text
        root.dataset.largeText = this.settings.largeText ? 'true' : 'false';
    }

    /**
     * Load settings from localStorage
     */
    private loadSettings(): void {
        try {
            const saved = localStorage.getItem('mk_accessibility');
            if (saved) {
                const parsed = JSON.parse(saved);
                this.settings = { ...DEFAULT_SETTINGS, ...parsed };
            }
        } catch {
            // Use defaults
        }

        // Detect system preferences (only if matchMedia is available)
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                this.settings.reducedMotion = true;
            }
            if (window.matchMedia('(prefers-contrast: more)').matches) {
                this.settings.highContrast = true;
            }
        }
    }

    /**
     * Save settings to localStorage
     */
    private saveSettings(): void {
        try {
            localStorage.setItem('mk_accessibility', JSON.stringify(this.settings));
        } catch {
            // Ignore storage errors
        }
    }

}

export default AccessibilityManager;
