import { expect, test, vi } from 'vitest'
vi.hoisted(() => { (globalThis as any).window ??= globalThis })
import { fit, MODELS, onlyJson, trim } from './local'
test('picks JSON out of a chatty answer', () => { expect(JSON.parse(onlyJson('Sure!\n```json\n{"a":{"b":1}}\n```'))).toEqual({ a: { b: 1 } }); expect(onlyJson('nope')).toBe('nope') })
test('long prompts keep their start and end', () => { const t = trim('A' + 'x'.repeat(20000) + 'Z'); expect(t.length).toBeLessThan(8600); expect(t[0] + t.at(-1)).toBe('AZ'); expect(trim('short')).toBe('short') })
test('fits models to memory', () => { expect(fit('gemma-e2b', 7.4e9)).toBe('good'); expect(fit('gemma-e2b', 5.6e9)).toBe('slow'); expect(fit('gemma-e2b', 3.7e9)).toBe('no'); expect(fit('gemma-e4b', 11.3e9)).toBe('good'); expect(fit('gemma-e4b', 7.4e9)).toBe('no') })
test('models are pinned and checkable', () => { for (const m of Object.values(MODELS)) { expect(m.url).toMatch(/^https:\/\/huggingface\.co\/litert-community\/[\w.-]+\/resolve\/[0-9a-f]{40}\/[\w.-]+\.litertlm$/); expect(m.sha).toMatch(/^[0-9a-f]{64}$/) } })
