// Card Animation System for Mage Knight
// Premium card interactions with smooth, physics-based animations

/**
 * Animate a card being drawn from the deck
 * @param {HTMLElement} cardElement - The card DOM element
 * @param {number} index - Card index for staggered animation
 * @returns {Promise} Resolves when animation completes
 */
export function animateCardDraw(cardElement: HTMLElement, index: number = 0): Promise<void> {
    return new Promise((resolve) => {
        // Set initial state
        cardElement.style.transform = 'translateX(-200px) translateY(100px) scale(0.5) rotate(-20deg)';
        cardElement.style.opacity = '0';

        // Delay based on index for staggered effect
        const delay = index * 80;

        setTimeout(() => {
            // Ease out without overshoot: a springy curve carried the last
            // card past its place, and the hand flashed a scrollbar.
            cardElement.style.transition = 'all 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
            cardElement.style.transform = 'translateX(0) translateY(0) scale(1) rotate(0deg)';
            cardElement.style.opacity = '1';

            setTimeout(resolve, 600);
        }, delay);
    });
}

/**
 * Animate a card being played to the play area
 * @param {HTMLElement} cardElement - The card DOM element
 * @param {HTMLElement} targetElement - The target play area element
 * @returns {Promise} Resolves when animation completes
 */
export function animateCardPlay(cardElement: HTMLElement, targetElement: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
        const cardRect = cardElement.getBoundingClientRect();
        const targetRect = targetElement.getBoundingClientRect();

        // Calculate arc trajectory
        const deltaX = targetRect.left - cardRect.left;
        const deltaY = targetRect.top - cardRect.top;

        // Clone for animation (original stays for reference)
        const clone = cardElement.cloneNode(true) as HTMLElement;
        clone.style.position = 'fixed';
        clone.style.left = `${cardRect.left}px`;
        clone.style.top = `${cardRect.top}px`;
        clone.style.width = `${cardRect.width}px`;
        clone.style.zIndex = '9999';
        clone.style.pointerEvents = 'none';
        document.body.appendChild(clone);

        // Hide original
        cardElement.style.opacity = '0';

        // Animate clone
        let progress = 0;
        const duration = 500;
        const startTime = performance.now();

        function animate(currentTime: number) {
            progress = Math.min((currentTime - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic

            // Arc trajectory (parabola)
            const arcHeight = -100; // Negative for upward arc
            const x = deltaX * eased;
            const y = deltaY * eased + arcHeight * Math.sin(progress * Math.PI);

            clone.style.transform = `translate(${x}px, ${y}px) rotate(${progress * 360}deg) scale(${1 - progress * 0.3})`;
            clone.style.opacity = `${1 - progress * 0.5}`;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                clone.remove();
                // Restore the original — it was hidden for the flight and
                // otherwise stays invisible in the played pile forever.
                cardElement.style.opacity = '';
                resolve();
            }
        }

        requestAnimationFrame(animate);
    });
}
