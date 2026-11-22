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

    let date = edtf('2014-12-08T11:46Z')
    date.timeZone = 'America/New_York'
    expect(date.edtf).to.eql('2014-12-08T11:46:00.000Z')
  })
})
