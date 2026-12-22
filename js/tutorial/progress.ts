/**
 * Which chapters the player has finished (kept in the browser), and the
 * check mark on every button that starts one ([data-chapter]).
 */
const KEY = 'mk_chapters_done';

export function chaptersDone(): number[] {
    try {
        const list = JSON.parse(localStorage.getItem(KEY) || '[]');
        const done: number[] = Array.isArray(list) ? list.filter((n) => typeof n === 'number') : [];
        // Before chapters were counted there was only this mark.
        if (!done.includes(1) && localStorage.getItem('mk_tutorial_completed') === 'true') done.push(1);
        return done;
    } catch {
        return [];
    }
}

export function saveChapterDone(chapter: number): void {
    try {
        localStorage.setItem(KEY, JSON.stringify([...new Set([...chaptersDone(), chapter])].sort()));
    } catch { /* no storage available */ }
    markChaptersDone();
}

export function markChaptersDone(): void {
    const done = chaptersDone();
    document.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el) => {
        el.classList.toggle('is-done', done.includes(Number(el.dataset.chapter)));
    });
}
