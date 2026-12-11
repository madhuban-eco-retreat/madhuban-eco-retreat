/** Current time in ms. Kept out of components so server pages can read the clock. */
export function nowMs() {
    return Date.now();
}
