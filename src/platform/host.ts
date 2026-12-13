// The host the game runs in. Game Vibes opens the game as a page in its own history, so "leave"
// means history.back(). In a plain browser tab with no history there is nowhere to leave to, and
// the UI should hide the Leave/Q hints.
export const canLeave = (): boolean => history.length > 1;
export function leaveGame(): void { if (canLeave()) history.back(); }
