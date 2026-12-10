/**
 * Shared, tokens-only UI for the mini-games. No red/error styling exists in any
 * of these components — see GameFeedback for where that rule is centralised.
 */

export { GameBoard } from './GameBoard';
export { GameShell } from './GameShell';
export { GamePrompt } from './GamePrompt';
export { GameChoiceButton } from './GameChoiceButton';
export type { ChoiceHighlight } from './GameChoiceButton';
export { MicButton } from './MicButton';
export { GameFeedback } from './GameFeedback';
export type { FeedbackTone } from './GameFeedback';
export { GameSummary } from './GameSummary';
