import { List } from '../index.js'

describe('List', () => {

  describe('.last', () => {
    it('is the end of a trailing range', () => {
      let list = new List('{1667,1670..1672}')

      expect(list.first.edtf).to.eql('1667')
      expect(list.last.edtf).to.eql('1672')
      expect(list.max).to.eql(Date.UTC(1672, 11, 31, 23, 59, 59, 999))
    })
  })

  describe('.edtf', () => {
    it('default', () =>
      expect(new List().edtf).to.eql('{}'))

    it('{YYYY}', () => {
      expect(new List(['2016']).edtf).to.eql('{2016}')
    })

    it('[..YYYY]', () => {
      expect(new List({ values: ['2016'], earlier: true }).edtf)
        .to.eql('{..2016}')
      expect(new List({ values: [], earlier: true }).edtf)
        .to.eql('{}')
    })

    it('[YYYY..]', () => {
      expect(new List({ values: ['2016'], later: true }).edtf)
        .to.eql('{2016..}')
      expect(new List({ values: [], later: true }).edtf)
        .to.eql('{}')
    })

    it('{YYYY..YYYY}', () => {
      expect(new List([['2016', '2018']]).edtf).to.eql('{2016..2018}')
    })
  })
})
