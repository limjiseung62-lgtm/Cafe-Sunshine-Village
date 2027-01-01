// UI lifecycle only. No save schema, session admission, grant, frame or clock changes.
export function createSavedExitLifecycle({ current, canLeave, setPending, detach }) {
    let pending = null;
    return Object.freeze({
        get blocking() { return pending !== null; },
        begin(game) {
            if (pending || !game || current() !== game || game.status !== 'RUNNING' || !canLeave(game)) return false;
            pending = game;
            try { setPending(true); } catch (error) { pending = null; throw error; }
            return true;
        },
        commit(game) {
            if (!pending || pending !== game || current() !== game || game.status !== 'RUNNING') return false;
            detach(game);
            if (current() !== null) throw Error('Saved game still active');
            pending = null;
            setPending(false);
            return true;
        },
        cancel(game) {
            if (pending !== game) return false;
            pending = null;
            setPending(false);
            return true;
        }
    });
}
