export type AccessOption = 'export' | 'webPortal' | 'desktop'
export type ModeOption = 'readOnly' | 'writeApproved' | 'writeAuto'
export type DataOption = 'noPii' | 'piiMaskera' | 'piiLocal'
export type FrequencyOption = 'daily' | 'weekly' | 'rare'
export type TermsOption = 'clear' | 'check' | 'blocked'
export type DestOption = 'system' | 'mcp' | 'local'

export type FeasibilityAnswers = {
  access: AccessOption
  mode: ModeOption
  data: DataOption
  frequency: FrequencyOption
  terms: TermsOption
  dest: DestOption
}

export type VerdictKind = 'blocked' | 'lowRoi' | 'exportAdapter' | 'webAdapter' | 'uiAutomation'

export type SafeguardKey =
  | 'readWriteSplit'
  | 'readAfterWrite'
  | 'maskeraLocal'
  | 'localOnly'
  | 'termsCheck'
  | 'monitoring'

export type FeasibilityResult = {
  verdict: VerdictKind
  safeguards: SafeguardKey[]
  recommendMaskera: boolean
  recommendMcp: boolean
}

export const defaultAnswers: FeasibilityAnswers = {
  access: 'webPortal',
  mode: 'readOnly',
  data: 'piiMaskera',
  frequency: 'daily',
  terms: 'clear',
  dest: 'mcp',
}

/** Pure deterministic evaluation for the no-signup feasibility checklist.
    Always checks hard blockers (contract terms, low frequency) before
    recommending an integration pattern and required safeguards. */
export function evaluateFeasibility(answers: FeasibilityAnswers): FeasibilityResult {
  const safeguards: SafeguardKey[] = []

  if (answers.mode !== 'readOnly') {
    safeguards.push('readWriteSplit', 'readAfterWrite')
  }
  if (answers.data === 'piiMaskera') {
    safeguards.push('maskeraLocal')
  } else if (answers.data === 'piiLocal') {
    safeguards.push('localOnly')
  }
  if (answers.terms === 'check') {
    safeguards.push('termsCheck')
  }
  if (answers.access !== 'export') {
    safeguards.push('monitoring')
  }

  let verdict: VerdictKind
  if (answers.terms === 'blocked') {
    verdict = 'blocked'
  } else if (answers.frequency === 'rare') {
    verdict = 'lowRoi'
  } else if (answers.access === 'export') {
    verdict = 'exportAdapter'
  } else if (answers.access === 'webPortal') {
    verdict = 'webAdapter'
  } else {
    verdict = 'uiAutomation'
  }

  return {
    verdict,
    safeguards,
    recommendMaskera: answers.data === 'piiMaskera',
    recommendMcp: answers.dest === 'mcp',
  }
}
