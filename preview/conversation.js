// Transcript, presentation preferences and server-issued context are page-only.
// Only recent user questions are eligible for history. The server validates
// the separate context token and reads the actual figures afresh.
export const MAX_TURNS = 20;
export const MAX_HISTORY = 4;
export const IDLE_MS = 15 * 60 * 1000;

export function replyOptions(turns,question) {
  const text=question.trim().toLowerCase().replace(/’/g,"'");
  const last=turns.at(-1);
  const reset=/\b(?:normal (?:answers|replies|length)|stop keeping (?:it|things) short|no need to (?:be brief|keep it short)|(?:longer|full|detailed) (?:answers|replies)|you can be (?:more )?detailed)\b/.test(text);
  const prefer=/\b(?:keep (?:it|things|this|your (?:answers|replies)|answers|replies) (?:short|brief|concise)|(?:short|brief|concise|one[- ]line) (?:answers|replies)|be (?:brief|concise))\b/.test(text);
  const once=/\b(?:this (?:one|time|answer) only|just (?:this|for now)|for this (?:one|answer))\b/.test(text);
  const preferBrief=!reset && (once ? last?.preferBrief===true : prefer || last?.preferBrief===true);
  const details=/\b(?:why|explain|details?|breakdown|break (?:it|that) down|walk me through|show (?:me )?(?:the )?(?:math|work|transactions|charges)|step by step|how did)\b/.test(text);
  // A short explanation is still an explanation. Only a direct request
  // for the figures alone should turn off interpretation.
  const numbersOnly=/\b(?:(?:numbers|figures) only|stick to (?:the )?numbers|no commentary|just (?:the )?(?:amounts?|totals?|numbers?|figures?))\b/.test(text);
  const brief=!reset && !details && numbersOnly;
  const concise=!brief && !reset && !details && (preferBrief || prefer || /\b(?:one (?:line|sentence)|no speech|quick answer)\b/.test(text));
  return {brief,preferBrief,...(concise?{concise:true}:{})};
}

// Don't try to recognize follow-ups from English phrases. The interpreter
// needs the same window for a full question, a correction or a short reply.
export function contextFor(turns) {
  return turns.slice(-MAX_HISTORY).map(turn => turn.question).filter(q => typeof q === 'string');
}

export function forgetConversation(a) {
  Object.assign(a, { turns: [], laid: null, details: [], context: '', editQuestion: '', nextStep: '', outcome: '', draft: '', question: '', answer: '', warnings: [], expires: 0 });
}
