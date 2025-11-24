import { describe, it, expect } from 'vitest'
import { getTodayISO, getWeekStartISO, formatMinutes, formatDate, classNames } from './utils'

describe('getTodayISO', () => {
  it('returns a date string in YYYY-MM-DD format', () => {
    const today = getTodayISO()
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('getWeekStartISO', () => {
  it('returns Monday of the current week', () => {
    const weekStart = getWeekStartISO(new Date('2024-01-10')) // Wednesday
    expect(weekStart).toBe('2024-01-08') // Monday
  })

  it('handles Sunday correctly', () => {
    const weekStart = getWeekStartISO(new Date('2024-01-14')) // Sunday
    expect(weekStart).toBe('2024-01-08') // Previous Monday
  })

  it('returns same date for Monday', () => {
    const weekStart = getWeekStartISO(new Date('2024-01-08')) // Monday
    expect(weekStart).toBe('2024-01-08')
  })
})

describe('formatMinutes', () => {
  it('formats minutes less than 60', () => {
    expect(formatMinutes(30)).toBe('30m')
    expect(formatMinutes(5)).toBe('5m')
  })

  it('formats hours only when no remaining minutes', () => {
    expect(formatMinutes(60)).toBe('1h')
    expect(formatMinutes(120)).toBe('2h')
  })

  it('formats hours and minutes', () => {
    expect(formatMinutes(90)).toBe('1h 30m')
    expect(formatMinutes(150)).toBe('2h 30m')
  })
})

describe('formatDate', () => {
  it('formats date string correctly', () => {
    const formatted = formatDate('2024-01-15')
    expect(formatted).toContain('Jan')
    expect(formatted).toContain('15')
  })
})

describe('classNames', () => {
  it('joins class names with space', () => {
    expect(classNames('foo', 'bar', 'baz')).toBe('foo bar baz')
  })

  it('filters out falsy values', () => {
    expect(classNames('foo', false, 'bar', undefined, 'baz')).toBe('foo bar baz')
  })

  it('returns empty string for no truthy values', () => {
    expect(classNames(false, undefined, '')).toBe('')
  })
})
