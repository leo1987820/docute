import assert from 'assert'
import {createLocalSearchHandler} from '..'

describe('plugins/local-search', () => {
  it('loads searchable pages from sidebar links and route content', async () => {
    const requestedFiles = []
    const api = {
      hooks: {
        processPromise(_, value) {
          return Promise.resolve(value)
        }
      },
      store: {
        getters: {
          config: {
            sourcePath: '/docs',
            fetchOptions: {credentials: 'same-origin'},
            sidebar: [
              {
                title: 'Guide',
                children: [
                  {title: 'Install', link: '/install'},
                  {title: 'External', link: 'https://example.com'}
                ]
              },
              {title: 'Inline', link: '/inline'}
            ],
            routes: {
              '/inline': {
                content:
                  '# Inline\n\n## Route Content\n\nConfigured route body.'
              }
            }
          }
        }
      }
    }

    const fetchFile = (url, options) => {
      requestedFiles.push({url, options})
      return Promise.resolve({
        text() {
          return Promise.resolve(
            '# Install\n\n## Setup\n\nFetched setup guide.'
          )
        }
      })
    }

    const handler = createLocalSearchHandler(api, {fetchFile})
    const fetchedResults = await handler('setup')
    const inlineResults = await handler('route content')

    assert.deepStrictEqual(requestedFiles, [
      {
        url: '/docs/install.md',
        options: {credentials: 'same-origin'}
      }
    ])
    assert.strictEqual(fetchedResults[0].link, '/install#setup')
    assert.strictEqual(inlineResults[0].link, '/inline#route-content')
  })
})
