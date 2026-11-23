import assert from './assert.js'
import { Bitmask } from './bitmask.js'
import { ExtDateTime } from './interface.js'
import { mixin } from './mixin.js'
import { format } from './format.js'
import { offsetToTimeZone } from './util.js'

const { abs, sign } = Math
const { isArray } = Array

const P = new WeakMap()
const U = new WeakMap()
const A = new WeakMap()
const X = new WeakMap()
const O = new WeakMap()

const PM = [Bitmask.YMD, Bitmask.Y, Bitmask.YM, Bitmask.YMD]

export class Date extends globalThis.Date {
  constructor(...args) { // eslint-disable-line complexity
    let precision = 0
    let uncertain, approximate, unspecified, offset

    switch (args.length) {
    case 0:
      break

    case 1:
      switch (typeof args[0]) {
      case 'number':
        break

      case 'string':
        args = [Date.parse(args[0])]

      // eslint-disable-next-line no-fallthrough
      case 'object':
        if (isArray(args[0]))
          args[0] = { values: args[0] }

        {
          let obj = args[0]

          assert(obj != null)
          if (obj.type) assert.equal('Date', obj.type)

          if (obj instanceof Date) {
            // Copies keep the instant, fractions of a second included.
            precision = obj.precision
            args = [obj.getTime()]

          } else if (obj.values && obj.values.length) {
            precision = obj.values.length
            args = obj.values.slice()

            // ECMA Date constructor needs at least two date parts!
            if (args.length < 2) args.push(0)

            if (obj.offset && precision > 3) {
              if (args.length < 3) args.push(1)
              while (args.length < 5) args.push(0)

              // ECMA Date constructor handles overflows so we
              // simply subtract the offset here!
              args[4] = args[4] - obj.offset
            }

            let UTCDateTime = ExtDateTime.UTC(...args)

            const mask = new Bitmask(obj.unspecified)
            if (mask.test(Bitmask.YEAR) > 0 &&
            !mask.test(Bitmask.MONTH) &&
            !mask.test(Bitmask.DAY)) {
              let date = new global.Date(UTCDateTime),
                year = date.getUTCFullYear(),
                day = date.getUTCDate()
              const leapYear = mask.lastLeapYear(abs(year))
              if (leapYear !== abs(year)) {
                args[0] = leapYear * (year < 0 ? -1 : 1)
                let newUTCDateTime = ExtDateTime.UTC(...args),
                  newDate = new global.Date(newUTCDateTime),
                  newDay = newDate.getUTCDate()
                if (newDay !== day) UTCDateTime = newUTCDateTime
              }
            }

            args = [UTCDateTime]
          }

          ({ uncertain, approximate, unspecified, offset } = obj)

          // Only date-times have an offset.
          if (precision < 4) offset = undefined
        }
        break

      default:
        throw new RangeError('Invalid time value')
      }

      break

    default:
      precision = args.length
    }

    super(...args)

    this.precision = precision

    this.uncertain = uncertain
    this.approximate = approximate
    this.unspecified = unspecified
    O.set(this, offset ?? undefined)
  }

  set precision(value) {
    P.set(this, (value > 6) ? 6 : Number(value))
  }

  get precision() {
    return P.get(this)
  }

  set uncertain(value) {
    U.set(this, this.bits(value))
  }

  get uncertain() {
    return U.get(this)
  }

  set approximate(value) {
    A.set(this, this.bits(value))
  }

  get approximate() {
    return A.get(this)
  }

  set unspecified(value) {
    X.set(this, new Bitmask(value))
  }

  get unspecified() {
    return X.get(this)
  }

  // The offset in minutes as written; undefined for floating times.
  get offset() {
    return O.get(this)
  }

  get timeZone() {
    let { offset } = this
    return (offset == null) ? undefined : offsetToTimeZone(offset)
  }

  get atomic() {
    return !(
      (this.precision && this.precision < 6) || this.unspecified.value
    )
  }

  get min() {
    // TODO uncertain and approximate

    if (this.unspecified.value && this.year < 0) {
      let values = this.unspecified.max(this.values.map(Date.pad))
      values[0] = -values[0]
      return (new Date({ values })).getTime()
    }

    return this.getTime()
  }

  get max() {
    // TODO uncertain and approximate
    return (this.atomic) ? this.getTime() : step(this, 1).getTime() - 1
  }

  get year() {
    return atOffset(this).getUTCFullYear()
  }

  get month() {
    return atOffset(this).getUTCMonth()
  }

  get date() {
    return atOffset(this).getUTCDate()
  }

  get hours() {
    return atOffset(this).getUTCHours()
  }

  get minutes() {
    return atOffset(this).getUTCMinutes()
  }

  get seconds() {
    return atOffset(this).getUTCSeconds()
  }

  get values() {
    let date = atOffset(this)
    let values = [
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds()
    ]

    return this.precision ? values.slice(0, this.precision) : values
  }

  /**
   * Returns the next second, day, month, or year, depending on
   * the current date's precision. Uncertain, approximate and
   * unspecified masks are copied.
   */
  next(k = 1) {
    if (!this.unspecified.value) return step(this, k)

    // Step one block of the mask at a time and hold the lowest
    // unspecified digits, as when parsed.
    let date = this

    for (let i = 0; i < abs(k); ++i) {
      let { values, unspecified, uncertain, approximate } = step(date, sign(k))
      let bc = values[0] < 0

      values = unspecified.min(values.map(Date.pad))
      if (bc) values[0] = -values[0]

      date = new Date({ values, unspecified, uncertain, approximate })
    }

    return date
  }

  prev(k = 1) {
    return this.next(-k)
  }

  *[Symbol.iterator]() {
    let cur = this

    while (cur <= this.max) {
      yield cur
      cur = cur.next()
    }
  }

  toEDTF() {
    if (!this.precision) return this.toISOString()

    let values = this.values
    let sign = (values[0] < 0) ? '-' : ''

    values = values.map(Date.pad)

    if (this.precision > 3) {
      let datePart = sign + values.slice(0, 3).join('-')
      let timePart = values.slice(3).join(':')

      let ms = this.getUTCMilliseconds()
      if (ms) {
        timePart += `.${String(ms).padStart(3, '0').replace(/0+$/, '')}`
      }

      let { offset } = this
      if (offset != null) {
        timePart += offset ? offsetToTimeZone(offset) : 'Z'
      }

      return `${datePart}T${timePart}`
    }

    if (this.unspecified.value)
      return sign + this.unspecified.masks(values).join('-')

    if (this.uncertain.value)
      values = this.uncertain.marks(values, '?')

    if (this.approximate.value) {
      values = this.approximate.marks(values, '~')
        .map(value => value.replace(/(~\?)|(\?~)/, '%'))
    }

    return  sign + values.join('-')
  }

  format(...args) {
    return format(this, ...args)
  }

  static pad(number, idx = 0) {
    if (!idx) { // idx 0 = year, 1 = month, ...
      let k = abs(number)

      if (k < 10)   return `000${k}`
      if (k < 100)  return `00${k}`
      if (k < 1000) return `0${k}`

      return `${k}`
    }

    if (idx === 1) number = number + 1

    return (number < 10) ? `0${number}` : `${number}`
  }

  bits(value) {
    if (value === true)
      value = PM[this.precision > 3 ? 3 : this.precision]

    return new Bitmask(value)
  }
}

mixin(Date, ExtDateTime)

// Shared native date whose UTC fields are the date's clock time.
const CLOCK = new globalThis.Date(0)

function atOffset(date) {
  let { offset } = date
  if (offset == null)
    return date

  CLOCK.setTime(date.getTime() + offset * 60000)
  return CLOCK
}

// Steps from the last date the mask allows in the step's direction.
function step(date, k) {
  let { values, unspecified, uncertain, approximate, offset } = date

  if (unspecified.value) {
    let bc = values[0] < 0

    values = (k < 0) ^ bc ?
      unspecified.min(values.map(Date.pad)) :
      unspecified.max(values.map(Date.pad))

    if (bc) values[0] = -values[0]
  }

  values.push(values.pop() + k)

  if (values.length === 6)
    values.push(date.getUTCMilliseconds())

  return new Date({ values, unspecified, uncertain, approximate, offset })
}

export const pad = Date.pad
