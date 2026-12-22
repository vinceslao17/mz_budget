import { SWIPE_THRESHOLD, swipeDirection } from './reviewQueue';

describe('swipeDirection', () => {
  it('approves to the right and skips to the left past the threshold', () => {
    expect(swipeDirection(SWIPE_THRESHOLD)).toBe('approve');
    expect(swipeDirection(-SWIPE_THRESHOLD)).toBe('skip');
  });

  it('does nothing for a short drag', () => {
    expect(swipeDirection(SWIPE_THRESHOLD - 1)).toBeNull();
    expect(swipeDirection(-20)).toBeNull();
  });
});
