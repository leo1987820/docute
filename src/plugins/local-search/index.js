import {getFilenameByPath, getFileUrl, isExternalLink} from '../../utils'
import {buildEntriesFromPages, searchEntries} from './search-index'

const collectSidebarLinks = sidebar => {
  return (sidebar || []).reduce((links, item) => {
    if (item.link) {
      links.push(item)
    }

    const children = item.children || item.links || []
    return links.concat(collectSidebarLinks(children))
  }, [])
}

const normalizePath = link => {
  return link.split('#')[0] || '/'
}

const resolvePage = async (api, path, fetchFile) => {
  const {config} = api.store.getters
  const route = (config.routes && config.routes[path]) || {}
  const page = {
    markdown: true,
    ...route
  }

  if (!page.content && !page.file) {
    const filename = getFilenameByPath(path)
    page.file = getFileUrl(config.sourcePath, filename)
  }

  if (!page.content && page.file) {
    page.content = await fetchFile(page.file, config.fetchOptions).then(res =>
      res.text()
    )
  }

  if (page.markdown !== false) {
    page.content = await api.hooks.processPromise(
      'processMarkdown',
      page.content
    )
  }

  return {
    path,
    title: page.title,
    markdown: page.markdown,
    content: page.content
  }
}

export const createLocalSearchHandler = (api, options = {}) => {
  const fetchFile = options.fetchFile || fetch
  let cacheKey
  let entriesPromise

  return async keyword => {
    const links = collectSidebarLinks(api.store.getters.config.sidebar)
      .map(item => normalizePath(item.link))
      .filter(link => !isExternalLink(link))
      .filter((link, index, arr) => arr.indexOf(link) === index)

    const nextCacheKey = JSON.stringify(links)

    if (cacheKey !== nextCacheKey) {
      cacheKey = nextCacheKey
      entriesPromise = Promise.all(
        links.map(link => resolvePage(api, link, fetchFile))
      ).then(pages => buildEntriesFromPages(pages))
    }

    return searchEntries(await entriesPromise, keyword, options)
  }
}

export default (options = {}) => {
  return {
    name: 'local-search',
    extend(api) {
      api.enableSearch({
        handler: createLocalSearchHandler(api, options)
      })
    }
  }
}
