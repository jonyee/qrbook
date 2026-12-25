import assert from 'node:assert/strict'
import test from 'node:test'
import { giftCode, wrapLines } from '../src/card.js'

test('gift links must be complete web URLs, not email text or other schemes', () => {
  for (const input of ['', 'https://', 'See https://example.org', 'file:///gift']) {
    assert.throws(() => giftCode(input), /complete gift link/)
  }
  const link = 'https://example.org/gift?code=ABC%2B123&item=2#redeem'
  assert.deepEqual(giftCode(`  ${link} `), giftCode(link))
})

test('QR capacity accounts for multibyte characters', () => {
  const prefix = 'https://example.org/'
  const link = prefix + 'a'.repeat(2331 - prefix.length - 2) + 'é'
  assert.doesNotThrow(() => giftCode(link))
  assert.throws(() => giftCode(link + 'a'), /too long/)
})

test('the printed link preserves the entire encoded URL across line breaks', () => {
  const link = 'https://example.org/gift?code=AbC%2B123%2Fxyz&item=2#redeem'
  const code = giftCode(`  ${link}  `)
  const lines = wrapLines(code.link, line => line.length <= 20)
  assert.ok(lines.every(line => line.length <= 20))
  assert.equal(lines.join(''), link)
})

test('notes wrap at word boundaries and preserve blank lines', () => {
  assert.deepEqual(wrapLines('Hello Alex,\n\nEnjoy the book!', s => s.length <= 10),
    ['Hello', 'Alex,', '', 'Enjoy the', 'book!'])
})

test('a long word wraps without splitting a character and its accent', () => {
  assert.deepEqual(wrapLines('abcde\u0301fg', s => s.length <= 5), ['abcd', 'e\u0301fg'])
})
