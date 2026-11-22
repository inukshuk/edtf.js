import edtf, { format } from '../index.js'

const canFormatToParts =
  typeof Intl.DateTimeFormat.prototype.formatToParts === 'function'

describe('format', () => {
  it('is a function', () =>
    expect(format).to.be.a('function'))

  it('formats normal dates', () => {
    expect(format(new Date(2017, 4, 9), 'en-US')).to.eql('5/9/2017')
  })

  it('formats extended dates based on precision', () => {
    expect(format(edtf('2017'))).to.eql('2017')
    expect(format(edtf('2017-09'))).to.eql('9/2017')
    expect(format(edtf('2017-09-06'))).to.eql('9/6/2017')
  })

  describe('year precision', () => {
    it('formats parsed year-only strings as year', () => {
      expect(format(edtf('2017'))).to.eql('2017')
      expect(format(edtf('1999'))).to.eql('1999')
      expect(format(edtf('0800'))).to.eql('800')
      expect(format(edtf('2000'))).to.eql('2000')
    })
  })

  describe('year-month precision', () => {
    it('formats parsed year-month strings as month/year', () => {
      expect(format(edtf('2017-01'))).to.eql('1/2017')
      expect(format(edtf('2017-06'))).to.eql('6/2017')
      expect(format(edtf('2017-12'))).to.eql('12/2017')
      expect(format(edtf('1999-03'))).to.eql('3/1999')
    })
  })

  describe('year-month-day precision', () => {
    it('formats parsed full date strings as month/day/year', () => {
      expect(format(edtf('2017-01-01'))).to.eql('1/1/2017')
      expect(format(edtf('2017-06-15'))).to.eql('6/15/2017')
      expect(format(edtf('2017-12-31'))).to.eql('12/31/2017')
      expect(format(edtf('2016-02-29'))).to.eql('2/29/2016')
    })
  })

  describe('datetime precision', () => {
    it('formats parsed datetime strings with time', () => {
      let output = format(edtf('2017-06-15T12:00:00Z'), 'en-US')
      expect(output).to.match(/6\/15\/2017/)
      expect(output).to.match(/12:00:00/)
    })

    it('formats times to their precision', () => {
      let f = s => format(edtf(s), 'en-US')

      expect(f('2025-10-14T22')).to.match(/^10\/14\/2025, 10\sPM$/)
      expect(f('2025-10-14T22:05')).to.match(/^10\/14\/2025, 10:05\sPM$/)
      expect(f('2025-10-14T22:05:09'))
        .to.match(/^10\/14\/2025, 10:05:09\sPM$/)
      expect(f('2025-10-14T22:05Z'))
        .to.match(/^10\/14\/2025, 10:05\sPM\s(UTC|GMT)$/)
      expect(f('2025-10-14T22:05+02:00'))
        .to.match(/^10\/14\/2025, 10:05\sPM\sGMT\+2$/)
    })

    it('formats fractions of a second only when given', () => {
      let f = s => format(edtf(s), 'en-US')

      expect(f('2025-10-14T22:05:09.000')).to.match(/10:05:09\sPM$/)
      expect(f('2025-10-14T22:05:09.5')).to.match(/10:05:09\.5\sPM$/)
      expect(f('2025-10-14T22:05:09.120')).to.match(/10:05:09\.12\sPM$/)
      expect(f('2025-10-14T22:05:09.123')).to.match(/10:05:09\.123\sPM$/)
    })

    it('formats time intervals to their precision', () => {
      expect(format(edtf('2025-10-14T10:00/2025-10-14T12:30'), 'en-US'))
        .to.match(/^10\/14\/2025, 10:00\sAM\s–\s12:30\sPM$/)
    })
  })

  it('accepts standard options', () => {
    expect(format(edtf('2017-09-06'), 'en-US', {
      month: 'short',
      weekday: 'short'
    })).to.eql('Wed, Sep 6, 2017')
  })

  it('precision takes precedence over user options', () => {
    expect(format(edtf('2017'), 'en-US', {
      month: 'long',
      day: 'numeric'
    })).to.eql('2017')

    expect(format(edtf('2017-09'), 'en-US', {
      day: 'numeric',
      weekday: 'long'
    })).to.eql('9/2017')

    expect(format(edtf('2017-09-06'), 'en-US', {
      hour: 'numeric',
      minute: 'numeric'
    })).to.eql('9/6/2017')
  })

  it('allows overriding defaults within precision', () => {
    expect(format(edtf('2017'), 'en-US', {
      year: '2-digit'
    })).to.eql('17')

    expect(format(edtf('2017-09'), 'en-US', {
      month: 'long'
    })).to.eql('September 2017')

    expect(format(edtf('2017-09-06'), 'en-US', {
      month: 'short',
      weekday: 'short'
    })).to.eql('Wed, Sep 6, 2017')
  })

  it('formats uncertain/approximate dates', () => {
    expect(format(edtf('2017?'))).to.eql('2017 (?)')
    expect(format(edtf('2017~'))).to.eql('c. 2017')
  })

  it('formats unspecified parts', canFormatToParts ? () => {
    expect(format(edtf('2017-09-XX'), 'en-US', {
      month: 'short'
    })).to.eql('Sep X, 2017')

    expect(format(edtf('2017-XX-06'), 'en-US', {
      month: 'short'
    })).to.eql('XXX 6, 2017')

    expect(format(edtf('XXXX-09-06'), 'en-US', {
      month: 'short',
      year: '2-digit'
    })).to.eql('Sep 6, XX')

  } : null)

  it('formats datetime with explicit offset', () => {
    let date = edtf('2014-12-08T11:46:42+02:00')

    expect(date.timeZone).to.eql('+02:00')

    expect(format(date, 'en-US'))
      .to.match(/11:46:42\sAM\sGMT\+2/)

    expect(format(date, 'en-US', { timeZone: 'UTC', timeZoneName: 'short' }))
      .to.match(/9:46:42\sAM\sUTC/)
  })

  it('formats datetime with Z as UTC with label', () => {
    let date = edtf('2014-12-08T11:46:42Z')

    expect(date.timeZone).to.eql('+00:00')

    expect(format(date, 'en-US'))
      .to.match(/11:46:42\sAM\s(UTC|GMT)/)
  })

  it('formats datetime without offset as written, no label', () => {
    let date = edtf('2014-12-08T23:46:42')

    expect(date.timeZone).to.eql(undefined)

    let output = format(date, 'en-US')
    expect(output).to.match(/12\/8\/2014, 11:46:42\sPM/)
    expect(output).not.to.match(/UTC|GMT/)
  })

  it('formats in other time zones', () => {
    let date = edtf('2014-12-08T11:46:42Z')

    expect(format(date, 'en-US', {
      timeZone: 'America/New_York',
      timeZoneName: 'short'
    })).to.match(/6:46:42\sAM\sEST/)
  })

  it('allows overriding timeZoneName', () => {
    let date = edtf('2014-12-08T11:46:42+02:00')

    expect(format(date, 'en-US', { timeZoneName: 'longOffset' }))
      .to.match(/11:46:42\sAM\sGMT\+02:00/)
  })

  it('formats intervals at the offset of their lower end', () => {
    let interval = edtf('2025-10-14T10:00+02:00/2025-10-14T12:00+02:00')

    expect(format(interval, 'en-US'))
      .to.match(/^10\/14\/2025, 10:00\sAM\s–\s12:00\sPM\sGMT\+2$/)
  })

  it('formats seasons in UTC', () => {
    expect(format(edtf('1967-21'), 'en-US')).to.eql('1/1/1967')
  })

  it('formats simple intervals', () => {
    expect(format(edtf('2017/2025'))).to.match(/^2017\s–\s2025$/)
    expect(format(edtf('2017-01/2025-03'))).to.match(/^1\/2017\s–\s3\/2025$/)
    expect(format(edtf('2017-01/2017-03'))).to.match(/^1\/2017\s–\s3\/2017$/)
    expect(format(edtf('2017-01-10/2017-03-14')))
      .to.match(/^1\/10\/2017\s–\s3\/14\/2017$/)
  })
})
