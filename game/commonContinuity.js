import{knownMathManifest}from'../qb3/bridge.mjs';
import{commonBankPins}from'./commonBankPins.js';
// @ts-ignore Existing native scope comparator, also used by the portal bridge.
import { sameChoices } from './sq-learning/cafe-policy.mjs';
export const QB3_CONTINUITY_PIN = '2947f91645686b9fc3b13bae9aa4c7f26e6180e1c623c91da5f935efe4a361fb';
export const ISSUED_CONTINUITY_PIN='1e4acf80c8fb806b3b53339eca14252f4b6cace0c88c065d78e32b1545ce0f0e';
export const INSTALLED_CONTINUITY_PIN='9db64afb564eb1431ef3b67071abd41dda1e8829731022922df00d117da2f8e5';
export function isContinuousCheckpoint(prior) { return !!(prior?.version === 1 && prior.subject === 'math' && (knownMathManifest(prior.manifestSHA256) || (globalThis.__QB3_MODE==='all-grades-installed'&&(prior.manifestSHA256==='d820850998ab0589b35a93d2879644585e1c1e5d82eff50dc3620dca916c1922'||prior.manifestSHA256===INSTALLED_CONTINUITY_PIN)) || prior.manifestSHA256 === QB3_CONTINUITY_PIN || prior.manifestSHA256 === ISSUED_CONTINUITY_PIN || commonBankPins.some(p=>p.subject==='math' && p.manifestSHA256===prior.manifestSHA256))); }
export function sameContinuousStudy(prior, pool) { const choice = pool?.[0]?.commonChoice; return !!(isContinuousCheckpoint(prior) && choice?.subject === prior.subject && sameChoices(prior.choices, choice.choices)); }
