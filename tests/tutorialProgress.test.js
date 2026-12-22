import { describe, it, expect, beforeEach } from 'vitest';
import { chaptersDone, saveChapterDone } from '../js/tutorial/progress.js';

describe('finished chapters', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '<button data-chapter="1"></button><button data-chapter="2"></button>';
    });
    const marks = () => [...document.querySelectorAll('[data-chapter]')].map((b) => b.classList.contains('is-done'));

    it('marks only the finished chapter', () => {
        saveChapterDone(2);
        expect(chaptersDone()).toEqual([2]);
        expect(marks()).toEqual([false, true]);
    });

    it('counts the old completion mark as chapter 1', () => {
        localStorage.setItem('mk_tutorial_completed', 'true');
        expect(chaptersDone()).toEqual([1]);
    });

    it('survives broken storage', () => {
        localStorage.setItem('mk_chapters_done', '{oops');
        expect(chaptersDone()).toEqual([]);
    });
});
