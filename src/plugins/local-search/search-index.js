import {slugify} from '../../utils'

const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*\s*$/gm
const HTML_RE = /<[^>]+>/g
const MARKDOWN_LINK_RE = /\[([^\]]+)\]\([^)]+\)/g
const MARKDOWN_FORMAT_RE = /[`*_~>#-]/g
const WHITESPACE_RE = /\s+/g

const normalize = value => {
  return String(value || '')
    .replace(HTML_RE, '')
    .replace(WHITESPACE_RE, ' ')
    .trim()
    .toLowerCase()
}

const cleanText = value => {
  return String(value || '')
    .replace(MARKDOWN_LINK_RE, '$1')
    .replace(HTML_RE, '')
    .replace(MARKDOWN_FORMAT_RE, '')
    .replace(WHITESPACE_RE, ' ')
    .trim()
}

const createDescription = value => {
  const text = cleanText(value)
  return text.length > 160 ? `${text.slice(0, 157)}...` : text
}

const createSlugFactory = () => {
  const slugs = []

  return value => {
    let slug = slugify(value)
    slugs.push(slug)
    const sameSlugCount = slugs.filter(v => v === slug).length
    if (sameSlugCount > 1) {
      slug += `-${sameSlugCount}`
    }
    return slug
  }
}

const getTitleFromPath = path => {
  const cleaned = path
    .replace(/\/$/, '')
    .split('/')
    .filter(Boolean)
    .pop()
  return cleaned || 'Home'
}

const getMarkdownHeadings = content => {
  const headings = []
  let match

  while ((match = HEADING_RE.exec(content))) {
    headings.push({
      level: match[1].length,
      text: cleanText(match[2]),
      index: match.index,
      end: HEADING_RE.lastIndex
    })
  }

  return headings
}

export const buildEntriesFromPages = pages => {
  const entries = []

  for (const page of pages) {
    const path = page.path || '/'
    const content = page.content || ''
    const headings = page.markdown === false ? [] : getMarkdownHeadings(content)
    const createSlug = createSlugFactory()
    const headingSlugs = headings.map(heading => createSlug(heading.text))
    const titleHeading = headings.find(heading => heading.level === 1)
    const pageTitle =
      cleanText(page.title) ||
      (titleHeading && titleHeading.text) ||
      getTitleFromPath(path)

    entries.push({
      title: pageTitle,
      link: path,
      label: 'Page',
      body: cleanText(content),
      description: createDescription(content)
    })

    for (let index = 0; index < headings.length; index++) {
      const heading = headings[index]
      if (heading.level === 1) {
        continue
      }

      const nextHeading = headings[index + 1]
      const section = content.slice(
        heading.end,
        nextHeading ? nextHeading.index : content.length
      )

      entries.push({
        title: heading.text,
        link: `${path}#${headingSlugs[index]}`,
        label: `H${heading.level}`,
        body: cleanText(section),
        description: createDescription(section)
      })
    }
  }

  return entries
}

export const searchEntries = (entries, keyword, options = {}) => {
  const query = normalize(keyword)
  if (!query) {
    return []
  }

  const limit = options.limit || 20

  return entries
    .map((entry, index) => {
      const title = normalize(entry.title)
      const body = normalize(`${entry.body} ${entry.description}`)
      let score = 0

      if (title.includes(query)) {
        score += 10
      }
      if (body.includes(query)) {
        score += 1
      }

      return {entry, index, score}
    })
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(result => result.entry)
}
