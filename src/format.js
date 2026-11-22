import LC from '../locale-data/index.js'

// Floating times are on the UTC clock; zoned times set their own zone.
const TIME = {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  timeZone: 'UTC',
  timeZoneName: undefined
}

const DEFAULTS = [
  {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZoneName: undefined,
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
  },
  {
    year: 'numeric',
    timeZone: 'UTC',
    timeZoneName: undefined
  },
  {
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
    timeZoneName: undefined
  },
  {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
    timeZoneName: undefined
  },
  TIME,
  TIME,
  TIME
]

function configure(level, options) {
  options = { ...DEFAULTS[level], ...options }

  switch (level) {
  case 1:
    options.month = undefined
    // eslint-disable-next-line no-fallthrough
  case 2:
    options.day = undefined
    options.weekday = undefined
    // eslint-disable-next-line no-fallthrough
  case 3:
    options.hour = undefined
    options.minute = undefined
    options.second = undefined
    break
  case 4:
    options.minute = undefined
    // eslint-disable-next-line no-fallthrough
  case 5:
    options.second = undefined
  }

  return options
}

// The digits of a time's fraction of a second, if any.
function fraction(date) {
  let ms = (date.precision === 6) && date.getUTCMilliseconds()
  if (ms) return String(ms).padStart(3, '0').replace(/0+$/, '').length
}

function getCacheId(locale, options) {
  return `${locale}:${JSON.stringify(normalize(options))}`
}

function normalize(obj) {
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([, b]) => b != null)
      .sort(([a], [b]) => a.localeCompare(b)))
}

export function getFormat(date, locale, options) {
  if (date.isEDTF && date.precision == null)
    options = { timeZone: 'UTC', ...options }

  let opts = configure(date.precision, {
    fractionalSecondDigits: fraction(date),
    ...options
  })
  let id = getCacheId(locale, opts)

  if (!format.cache.has(id)) {
    if (format.cache.size >= 64)
      format.cache.clear()

    format.cache.set(id, new Intl.DateTimeFormat(locale, opts))
  }

  return format.cache.get(id)
}

function getPatternsFor(fmt) {
  const { locale, weekday, month, year } = fmt.resolvedOptions()
  const lc = LC[locale]

  if (lc == null) return null

  const variant = (weekday || month === 'long') ? 'long' :
    (!month || year === '2-digit') ? 'short' : 'medium'

  return {
    approximate: lc.date.approximate[variant],
    uncertain: lc.date.uncertain[variant]
  }
}

function isDMY(type) {
  return type === 'day' || type === 'month' || type === 'year'
}

function mask(date, parts) {
  let string = ''

  for (let { type, value } of parts) {
    string += (isDMY(type) && date.unspecified.is(type)) ?
      value.replace(/./g, 'X') :
      value
  }

  return string
}

// eslint-disable-next-line complexity
export function format(date, locale = 'en-US', options = {}) {
  const timeZone = (date.type === 'Interval') ?
    date.lower?.timeZone : date.timeZone

  if (timeZone && !options.timeZone) {
    options = {
      timeZoneName: 'short',
      ...options,
      timeZone
    }
  }

  const fmt = getFormat(date, locale, options)
  const pat = getPatternsFor(fmt)

  if (!date.isEDTF || pat == null) {
    return fmt.format(date)
  }

  if (date.type === 'Interval') {
    if (date.finite) {
      return fmt.formatRange(date.lower, date.upper)
    } else {
      throw new Error('cannot format infinite intervals')
    }
  }

  let string = (!date.unspecified.value || !fmt.formatToParts) ?
    fmt.format(date) :
    mask(date, fmt.formatToParts(date))


  if (date.approximate.value) {
    string = pat.approximate.replace('%D', string)
  }

  if (date.uncertain.value) {
    string = pat.uncertain.replace('%D', string)
  }

  return string
}

format.cache = new Map()
