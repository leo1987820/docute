import assert from 'assert'
import {buildEntriesFromPages, searchEntries} from '../search-index'

describe('plugins/local-search/search-index', () => {
  it('indexes page contents and markdown headings with anchor links', () => {
    const entries = buildEntriesFromPages([
      {
        path: '/guide',
        content: `
# Guide

Introductory content about Docute plugins.

## Install

Use npm to install Docute.

### Configure

Set the local search plugin in your config.

## Install

Duplicate headings keep stable anchor links.
`
      }
    ])

    assert.deepStrictEqual(
      entries.map(entry => ({
        title: entry.title,
        link: entry.link
      })),
      [
        {title: 'Guide', link: '/guide'},
        {title: 'Install', link: '/guide#install'},
        {title: 'Configure', link: '/guide#configure'},
        {title: 'Install', link: '/guide#install-2'}
      ]
    )

    const contentResults = searchEntries(entries, 'plugins')
    assert(contentResults.some(result => result.link === '/guide'))

    const headingResults = searchEntries(entries, 'configure')
    assert.strictEqual(headingResults[0].title, 'Configure')
    assert.strictEqual(headingResults[0].link, '/guide#configure')
  })
})
