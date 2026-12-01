import { describe, expect, it } from 'bun:test'
import { defaultAnswers, evaluateFeasibility } from '../src/lib/feasibility'

describe('feasibility check evaluation', () => {
  it('flags contract-blocked access above all other signals', () => {
    const res = evaluateFeasibility({ ...defaultAnswers, terms: 'blocked' })
    expect(res.verdict).toBe('blocked')
  })

  it('flags rare manual tasks as low ROI unless contract-blocked', () => {
    const res = evaluateFeasibility({ ...defaultAnswers, frequency: 'rare' })
    expect(res.verdict).toBe('lowRoi')
  })

  it('recommends export adapter when an export/API exists and avoids unnecessary monitoring warning', () => {
    const res = evaluateFeasibility({ ...defaultAnswers, access: 'export', data: 'noPii' })
    expect(res.verdict).toBe('exportAdapter')
    expect(res.safeguards).not.toContain('monitoring')
    expect(res.recommendMaskera).toBe(false)
  })

  it('recommends web adapter with Maskera, MCP, and write safeguards when writing via web portal', () => {
    const res = evaluateFeasibility({
      access: 'webPortal',
      mode: 'writeApproved',
      data: 'piiMaskera',
      frequency: 'daily',
      terms: 'check',
      dest: 'mcp',
    })
    expect(res.verdict).toBe('webAdapter')
    expect(res.recommendMaskera).toBe(true)
    expect(res.recommendMcp).toBe(true)
    expect(res.safeguards).toEqual(
      expect.arrayContaining(['readWriteSplit', 'readAfterWrite', 'maskeraLocal', 'termsCheck', 'monitoring']),
    )
  })

  it('recommends local-only safeguard and uiAutomation verdict for confidential desktop workflows', () => {
    const res = evaluateFeasibility({
      access: 'desktop',
      mode: 'readOnly',
      data: 'piiLocal',
      frequency: 'weekly',
      terms: 'clear',
      dest: 'local',
    })
    expect(res.verdict).toBe('uiAutomation')
    expect(res.safeguards).toContain('localOnly')
    expect(res.safeguards).toContain('monitoring')
    expect(res.recommendMaskera).toBe(false)
    expect(res.recommendMcp).toBe(false)
  })
})
