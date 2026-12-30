import edtf, {
  Date as ExtDate,
  Interval,
  List,
  Season,
  Set,
  Year
} from '../index.js'

describe('edtf', () => {

  it('is a function', () =>
    expect(edtf).to.be.a('function'))

  it('returns dates by default', () =>
    expect(edtf()).to.be.a.date.and.an.edtf)

  it('parses strings', () => {
    expect(edtf('2016-03')).to.be.an.edtf.and.produce([2016, 2])

    expect(edtf('[2016-03]')).to.be.instanceof(Set)
    expect(edtf('{2016..2020}')).to.be.instanceof(List)
    expect(edtf('2016/2019')).to.be.instanceof(Interval)
    expect(edtf('/1970-01-02')).to.be.instanceof(Interval)
    expect(edtf('/1969')).to.be.instanceof(Interval)
    expect(edtf('1969/')).to.be.instanceof(Interval)
    expect(edtf('1969/1970')).to.be.instanceof(Interval)
    expect(edtf('1970-02/')).to.be.instanceof(Interval)
    expect(edtf('2016-21')).to.be.instanceof(Season)
    expect(edtf('Y210001')).to.be.instanceof(Year)
  })

  it('parses date instances', () =>
    expect(edtf(new Date(Date.UTC(2014, 11, 8))))
      .to.be.an.edtf.and.produce([2014, 11, 8, 0, 0, 0]))

  it('parses integers', () =>
    expect(edtf(Date.UTC(2014, 11, 8)))
      .to.be.an.edtf.and.produce([2014, 11, 8, 0, 0, 0]))

  it('parses 5+ digits only as Unix epoch', () => {
    expect(edtf('2000'))
      .to.be.an.edtf.and.produce([2000])
    expect(edtf('20000'))
      .to.be.an.edtf.and.produce([1970, 0, 1, 0, 0, 20])
  })

  it('creates new extended date objects', () => {
    expect(edtf([2016, 2])).to.be.an.edtf.and.produce([2016, 2])

    let a = new ExtDate([2016])

    expect(edtf(a))
      .to.be.an.edtf
      .and.produce([2016])
      .and.not.equal(a)
  })

  it('roundtrips', () => {
    for (let string of [
      '2016',
      '2016-05',
      '2016-05-31',
      '2016?',
      '2016-05?',
      '2016-05-31?',
      '2016~-05?',
      '2016-~05',
      '20XX',
      '2XX6',
      '2019-X2-31',
      '2020-X2-31',
      '2020-X2-3X',
      '-0300',
      '-0300~',
      '03XX',
      '-0300-XX',
      '-03XX',
      '1985-04/..',
      '../1985',
      '2025-10-14T12Z',
      '2025-10-14T12:30',
      '2025-10-14T12:30Z',
      '2025-10-14T12:30-05:30',
      '2025-10-14T12:30:15',
      '2025-10-14T12:30:15+02:00',
      '2025-10-14T12:30:15.5Z',
      '2025-10-14T12:30:15.123',
      '2025-10-14T23:30:15.04+14:00',
      '0014-12-08T11:46:42Z',
      '-0044-03-15T12:00Z'

    ]) expect(edtf(string).edtf).to.eql(string)
  })

  it('uses the earliest month matching X2 that contains the day', () => {
    expect(edtf('2019-X2-28').values).to.eql([2019, 1, 28])
    expect(edtf('2019-X2-29').values).to.eql([2019, 11, 29])
    expect(edtf('2020-X2-29').values).to.eql([2020, 1, 29])
    expect(edtf('2020-X2-30').values).to.eql([2020, 11, 30])
  })

  it('writes times to their precision', () => {
    expect(edtf('2025-10-14T12:00:00.000Z').edtf)
      .to.eql('2025-10-14T12:00:00Z')
    expect(edtf('2025-10-14T12:00:00.100Z').edtf)
      .to.eql('2025-10-14T12:00:00.1Z')
    expect(edtf('2025-10-14T12:00:00+00:00').edtf)
      .to.eql('2025-10-14T12:00:00Z')
    expect(edtf('2025-10-14T24:00Z').edtf).to.eql('2025-10-15T00:00Z')
    expect(edtf('2025-10-14T23Z').next().edtf).to.eql('2025-10-15T00Z')
  })

  it('keeps floating times on the UTC clock', () => {
    expect(edtf('2025-10-14T22:30').values).to.eql([2025, 9, 14, 22, 30])
    expect(edtf('2025-10-14T22:30').timeZone).to.be.undefined
    expect(edtf([2025, 9, 14, 22, 30]).edtf).to.eql('2025-10-14T22:30')
    expect(new ExtDate([2025, 9, 14, 22, 30]).next().edtf)
      .to.eql('2025-10-14T22:31')
  })

  it('writes instants as ISO strings', () => {
    expect(edtf(Date.UTC(2014, 11, 8)).edtf)
      .to.eql('2014-12-08T00:00:00.000Z')
  })

  it('keeps the offset of zoned times', () => {
    expect(edtf('2025-10-14T22:30+02:00').offset).to.eql(120)
    expect(edtf('2025-10-14T22:30-05:30').offset).to.eql(-330)
    expect(edtf('2025-10-14T22:30Z').offset).to.eql(0)
    expect(edtf('2025-10-14T22:30').offset).to.be.undefined
    expect(edtf('2025-10-14').offset).to.be.undefined

    expect(edtf('2025-10-14T22:30+02:00').timeZone).to.eql('+02:00')
    expect(edtf('2025-10-14T22:30Z').timeZone).to.eql('+00:00')
  })

  it('gives the clock time of zoned times', () => {
    let date = edtf('2025-10-14T00:30+02:00')

    expect(date.values).to.eql([2025, 9, 14, 0, 30])
    expect([date.year, date.month, date.date]).to.eql([2025, 9, 14])
    expect([date.hours, date.minutes, date.seconds]).to.eql([0, 30, 0])

    expect(date.getUTCDate()).to.eql(13)
    expect(date.getUTCHours()).to.eql(22)
  })

  it('reads values at the offset given', () => {
    let date = new ExtDate({ values: [2015, 10, 16, 0, 7, 55], offset: 60 })

    expect(date.toISOString()).to.eql('2015-11-15T23:07:55.000Z')
    expect(date.edtf).to.eql('2015-11-16T00:07:55+01:00')
  })

  it('copies zoned times', () => {
    let date = edtf('2025-10-14T00:30+02:00')
    let copy = new ExtDate(date)

    expect(copy.getTime()).to.eql(date.getTime())
    expect(copy.edtf).to.eql('2025-10-14T00:30+02:00')
    expect(copy.next().edtf).to.eql('2025-10-14T00:31+02:00')
  })

  it('keeps fractions of a second in copies and steps', () => {
    let date = edtf('2025-10-14T10:00:15.5+02:00')

    expect(new ExtDate(date).edtf).to.eql('2025-10-14T10:00:15.5+02:00')
    expect(date.next().edtf).to.eql('2025-10-14T10:00:16.5+02:00')
    expect(date.prev().edtf).to.eql('2025-10-14T10:00:14.5+02:00')
  })

  it('ignores offsets of dates', () => {
    let date = new ExtDate({ values: [2016], offset: 60 })

    expect(date.offset).to.be.undefined
    expect(date.min).to.eql(Date.UTC(2016, 0, 1))
    expect(date.edtf).to.eql('2016')
  })
})
