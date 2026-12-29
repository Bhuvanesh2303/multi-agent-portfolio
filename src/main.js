import './style.css'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const colors = ['#FFA94D', '#3BD9EC', '#A98BFF', '#FF7EB3', '#5EE6B0', '#FFD43B', '#FF8A80', '#7AA8FF']
const buildSelector = [
  '.site-header .brand', '.main-nav a', '.availability', '.availability > span',
  '.brand > span', '.hero-banner', '.banner-kicker', '.portfolio-word', '.hero-portrait', '.banner-index', '.banner-index span',
  '.hero-intro > *', '.text-link > span', '.hero-manifesto', '.stat', '.stat strong', '.stat span', '.scroll-cue', '.scroll-cue > span',
  '.section-heading > *', '.section-note', '.filter-tab', '.filter-tab > span', '.search-box', '.search-icon', '.search-shortcut',
  '.project-card', '.project-screen', '.project-type', '.project-meta h3', '.project-description', '.project-arrow',
  '.screen-glyco .glucose-card', '.screen-glyco .meal-tile', '.screen-glyco .insight-tile',
  '.brand-mark', '.food-mark', '.flood-mark', '.student-mark',
  '.screen-food .food-title', '.screen-food .food-stats > div', '.screen-food .food-match',
  '.screen-flood .map-panel', '.screen-flood .risk-panel',
  '.screen-student .student-head', '.screen-student .student-kpis > div', '.screen-student .student-chart',
  '.mini-chart i', '.meal-progress i', '.map-pin', '.risk-bars i', '.chart-area',
  '.no-results', '.comparison-heading > *', '.compare-stage', '.compare-label', '.compare-divider', '.compare-range',
  '.draft-paper', '.draft-paper > *', '.live-ui', '.live-ui > *', '.compare-caption', '.compare-hint',
  '.about-copy > *', '.about-tags span', '.process-step', '.process-step > *', '.quote-card', '.quote-card > *',
  '.skills-panel', '.skills-panel > *', '.skill-row', '.skill-row > *', '.skill-list li',
  '.journey-item', '.journey-item summary > *', '.journey-toggle', '.journey-detail > *', '.journey-certifications li',
  '.contact-copy > *', '.contact-cta', '.contact-links a', '.contact-links a > *',
  '.built-card', '.built-card-top > *', '.terminal-lines p', '.terminal-lines p > *', '.replay-button',
  '.site-footer > *', '.site-footer p span',
].join(',')

const wordmark = document.querySelector('.portfolio-word')
wordmark.innerHTML = 'POR<span class="sign-letter">T</span>F<span class="sign-letter">O</span>LI<span class="sign-letter">O</span>'

const explicitTargets = new Set(document.querySelectorAll(buildSelector))
document.querySelectorAll('#app *').forEach((element) => {
  if (!element.children.length && element.textContent.trim()) explicitTargets.add(element)
})
document.querySelectorAll('#app input').forEach((element) => explicitTargets.add(element))
document.querySelectorAll('.project-screen *').forEach((element) => {
  const hasDirectText = [...element.childNodes].some((node) =>
    node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
  )
  const isGraphic = element.matches('i, .map-pin, .chart-area')
  if (hasDirectText && !isGraphic) explicitTargets.add(element)
})

const buildTargets = [...explicitTargets].sort((a, b) => {
  if (a === b) return 0
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
})

buildTargets.forEach((element) => {
  element.dataset.build = ''
  element.dataset.buildDone = 'false'
  if (element.matches('.stat strong, .glucose-card > b, .meal-tile > b, .food-stats b, .match-score, .risk-score, .student-kpis b')) {
    element.dataset.buildKind = 'number'
    const textNode = [...element.childNodes].find((node) =>
      node.nodeType === Node.TEXT_NODE && /\d/.test(node.textContent),
    )
    element.dataset.originalText = element.textContent.trim()
    if (textNode) element.dataset.originalNodeText = textNode.textContent
  }
  if (element.matches('.hero-banner, .project-card, .project-screen, .compare-stage, .quote-card, .built-card, .skills-panel')) {
    element.dataset.buildKind = 'panel'
  }
  if (element.matches('input[type="range"]')) element.dataset.buildKind = 'control'
})

const cards = [...document.querySelectorAll('.project-card')]
const filterButtons = [...document.querySelectorAll('.filter-tab')]
const searchInput = document.querySelector('#project-search')
const noResults = document.querySelector('.no-results')
const compareStage = document.querySelector('#compare-stage')
const compareRange = document.querySelector('#compare-range')
let activeFilter = 'all'

function filterProjects() {
  const query = searchInput.value.trim().toLowerCase()
  let visibleCount = 0

  cards.forEach((card) => {
    const categories = card.dataset.category.split(' ')
    const matchesFilter = activeFilter === 'all' || categories.includes(activeFilter)
    const matchesSearch = card.dataset.search.includes(query)
    const visible = matchesFilter && matchesSearch
    card.hidden = !visible
    if (visible) visibleCount += 1
  })

  noResults.hidden = visibleCount > 0
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter
    filterButtons.forEach((item) => {
      const selected = item === button
      item.classList.toggle('active', selected)
      item.setAttribute('aria-pressed', String(selected))
    })
    filterProjects()
  })
})

searchInput.addEventListener('input', filterProjects)
filterProjects()

compareRange.addEventListener('input', () => {
  compareStage.style.setProperty('--compare-position', `${compareRange.value}%`)
})

const cursorLayer = document.createElement('div')
cursorLayer.className = 'agent-cursor-layer'
cursorLayer.setAttribute('aria-hidden', 'true')
document.body.append(cursorLayer)

const toolbar = document.createElement('aside')
toolbar.className = 'agent-toolbar'
toolbar.setAttribute('aria-label', 'Live build progress')
toolbar.innerHTML = `
  <div class="agent-toolbar-count"><span class="agent-count-value">0</span><span class="agent-count-label">agents</span></div>
  <div class="agent-toolbar-progress">
    <div class="agent-toolbar-status"><span class="agent-status">Building</span><span class="agent-layer-count">0 / ${buildTargets.length} layers</span></div>
    <div class="agent-progress-track"><i></i></div>
  </div>
  <button class="agent-replay" type="button" disabled><span aria-hidden="true">↻</span> Replay</button>
`
document.body.append(toolbar)

const countValue = toolbar.querySelector('.agent-count-value')
const countLabel = toolbar.querySelector('.agent-count-label')
const statusLabel = toolbar.querySelector('.agent-status')
const layerCount = toolbar.querySelector('.agent-layer-count')
const progressLine = toolbar.querySelector('.agent-progress-track i')
const replayButton = toolbar.querySelector('.agent-replay')
const contactReplayButton = document.querySelector('#replay-build')

if (reducedMotion) {
  countValue.textContent = '0'
  countLabel.textContent = 'agents'
  statusLabel.textContent = 'Live'
  layerCount.textContent = `${buildTargets.length} / ${buildTargets.length} layers`
  progressLine.style.width = '100%'
  replayButton.disabled = true
  contactReplayButton.disabled = true
  document.documentElement.classList.remove('agent-builder-pending')
} else {
  document.documentElement.classList.add('agent-builder')
  document.documentElement.classList.remove('agent-builder-pending')

  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true })
  const agents = []
  const taskQueue = []
  const queuedTargets = new Set()
  const startedSections = new Set()
  const completedTargets = new Set()
  const sectionElements = [...document.querySelectorAll(
    '.hero, .projects-section, .comparison, .about-section, .journey-section, .contact-section, .site-footer',
  )]
  const heroSection = document.querySelector('.hero')
  const targetSections = new Map(buildTargets.map((target) => [
    target,
    target.closest('.site-header') ? heroSection : sectionElements.find((section) => section.contains(target)),
  ]))
  let completedCount = 0
  let completed = false
  let pumping = false

  function updateToolbar() {
    countValue.textContent = String(completed ? 1 : agents.length)
    countLabel.textContent = completed ? 'agent' : 'agents'
    statusLabel.textContent = completed ? 'Live' : 'Building'
    layerCount.textContent = `${completedCount} / ${buildTargets.length} layers`
    gsap.to(progressLine, {
      width: `${buildTargets.length ? (completedCount / buildTargets.length) * 100 : 100}%`,
      duration: 0.2,
      overwrite: true,
    })
    replayButton.disabled = !completed
    contactReplayButton.disabled = !completed
  }

  function pointerMarkup(color) {
    return `<svg viewBox="0 0 25 30" focusable="false" aria-hidden="true">
      <path class="pointer-trail" d="M2 1v22l6-5 4 9 5-2-4-9 8-1z" fill="${color}" transform="translate(3 3)" />
      <path class="pointer-shape" d="M2 1v22l6-5 4 9 5-2-4-9 8-1z" fill="${color}" />
    </svg>`
  }

  function createAgent(index) {
    const cursor = document.createElement('div')
    const color = colors[index % colors.length]
    cursor.className = 'agent-cursor'
    cursor.dataset.agent = String(index)
    cursor.innerHTML = pointerMarkup(color)
    cursorLayer.append(cursor)
    const agent = {
      element: cursor,
      index,
      color,
      x: index % 2 === 0 ? 14 : window.innerWidth - 25,
      y: 112 + Math.floor(index / 2) * 42,
      busy: false,
      target: null,
      activeTarget: null,
      helperFor: null,
      box: null,
      mode: 'idle',
    }
    gsap.set(cursor, { x: agent.x, y: agent.y })
    agents.push(agent)
  }

  function addAgents(amount) {
    for (let index = 0; index < amount && agents.length < 22; index += 1) {
      createAgent(agents.length)
    }
    updateToolbar()
  }

  for (let index = 0; index < 18; index += 1) createAgent(index)
  updateToolbar()

  function targetRect(target) {
    return target.getBoundingClientRect()
  }

  function moveAgent(agent, x, y, duration = 0.25, ease = 'power2.out') {
    agent.mode = 'travel'
    return gsap.to(agent.element, {
      x,
      y,
      duration,
      ease,
      overwrite: true,
      onUpdate: () => {
        agent.x = Number(gsap.getProperty(agent.element, 'x'))
        agent.y = Number(gsap.getProperty(agent.element, 'y'))
      },
      onComplete: () => {
        agent.x = x
        agent.y = y
        agent.mode = 'idle'
      },
    })
  }

  function refreshIdleAssignments() {
    const activeTargets = [...new Set(agents.map((agent) => agent.activeTarget).filter(Boolean))]
    const queuedTargetsInView = taskQueue.filter((target) => {
      if (!target.getClientRects().length) return false
      const rect = targetRect(target)
      return rect.bottom > 0 && rect.top < window.innerHeight
    })
    const visibleUnbuiltTargets = buildTargets.filter((target) => {
      if (target.dataset.buildDone === 'true' || !target.getClientRects().length) return false
      const rect = targetRect(target)
      return rect.bottom > 0 && rect.top < window.innerHeight
    })
    const workTargets = activeTargets.length
      ? activeTargets
      : queuedTargetsInView.length
        ? queuedTargetsInView
        : visibleUnbuiltTargets

    agents.forEach((agent) => {
      if (agent.busy || agent.helperFor) return
      if (!workTargets.length) {
        agent.target = null
        return
      }
      agent.target = workTargets.reduce((nearest, target) => {
        const rect = targetRect(target)
        const distance = Math.hypot(agent.x - rect.left, agent.y - rect.top)
        return distance < nearest.distance ? { target, distance } : nearest
      }, { target: workTargets[0], distance: Infinity }).target
    })
  }

  function updateAgentPositions() {
    refreshIdleAssignments()
    agents.forEach((agent) => {
      if (agent.mode === 'typing') return
      if (agent.helperFor) {
        const rect = targetRect(agent.helperFor)
        const x = agent.index % 2 === 0 ? rect.right - 20 : rect.left + 5
        const y = agent.index % 2 === 0 ? rect.top + 2 : rect.bottom - 25
        agent.x = Math.min(Math.max(x, 2), window.innerWidth - 23)
        agent.y = Math.min(Math.max(y, 2), window.innerHeight - 28)
        gsap.set(agent.element, { x: agent.x, y: agent.y })
        return
      }
      if (agent.busy && agent.activeTarget) {
        const rect = targetRect(agent.activeTarget)
        agent.x = Math.min(Math.max(rect.left, 2), window.innerWidth - 23)
        agent.y = Math.min(Math.max(rect.top, 2), window.innerHeight - 28)
        gsap.set(agent.element, { x: agent.x, y: agent.y })
        if (agent.box) {
          agent.box.style.left = `${rect.left}px`
          agent.box.style.top = `${rect.top}px`
        }
        return
      }
      if (!agent.target) return
      const rect = targetRect(agent.target)
      const x = Math.min(Math.max(rect.left + 2 + (agent.index % 4) * 4, 2), window.innerWidth - 23)
      const y = Math.min(Math.max(rect.top + 2 + (agent.index % 3) * 4, 2), window.innerHeight - 28)
      agent.x = x
      agent.y = y
      gsap.set(agent.element, { x, y })
      if (agent.box) {
        agent.box.style.left = `${rect.left}px`
        agent.box.style.top = `${rect.top}px`
      }
    })
  }

  function updateProgress(target) {
    if (completedTargets.has(target)) return
    completedTargets.add(target)
    target.dataset.buildDone = 'true'
    completedCount += 1
    updateToolbar()
  }

  function hasUnbuiltAncestor(target) {
    let parent = target.parentElement
    while (parent && parent !== document.body) {
      if (parent.hasAttribute('data-build') && parent.dataset.buildDone !== 'true') return true
      parent = parent.parentElement
    }
    return false
  }

  function freeAgentFor(target) {
    const rect = targetRect(target)
    const freeAgents = agents.filter((agent) => !agent.busy)
    if (!freeAgents.length) return null
    return freeAgents.reduce((nearest, agent) => {
      const distance = Math.hypot(agent.x - rect.left, agent.y - rect.top)
      return distance < nearest.distance ? { agent, distance } : nearest
    }, { agent: freeAgents[0], distance: Infinity }).agent
  }

  function isAtBuildLine(element, section) {
    const owner = section || targetSections.get(element)
    const atFooterEnd = owner?.matches('.site-footer')
      && window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 1
    return targetRect(element).top <= window.innerHeight * 0.8 || atFooterEnd
  }

  function queueTarget(target, startNow = true) {
    const section = targetSections.get(target)
    if (
      !section
      || !startedSections.has(section)
      || !isAtBuildLine(target, section)
      || target.dataset.buildDone === 'true'
      || queuedTargets.has(target)
      || agents.some((agent) => agent.activeTarget === target)
    ) return
    queuedTargets.add(target)
    taskQueue.push(target)
    if (startNow) pumpQueue()
  }

  function numericData(target) {
    if (target.dataset.buildKind !== 'number') return null
    const textNode = [...target.childNodes].find((node) =>
      node.nodeType === Node.TEXT_NODE && /^\s*[\d,]+/.test(node.textContent),
    )
    const source = textNode ? textNode.textContent.trim() : target.textContent.trim()
    const text = target.dataset.originalText
    const match = source.match(/^([\d,]+(?:\.\d+)?)(.*)$/)
    if (!match) return null
    const suffix = match[2]
    if (suffix && !/^(?:\s*(?:%|mg\/dL|km|meals|\/\s*[\d,]+))$/.test(suffix)) return null
    return {
      text,
      node: textNode,
      originalNodeText: target.dataset.originalNodeText,
      value: Number(match[1].replace(/,/g, '')),
      decimals: (match[1].split('.')[1] || '').length,
      suffix,
    }
  }

  function isTextTarget(target) {
    if (target.matches('img, input, .hero-banner, .project-card, .project-screen, .stat, .compare-stage, .draft-paper, .live-ui, .built-card, .skills-panel')) return false
    return Boolean(target.textContent.trim())
  }

  function typeText(target, agent, done) {
    if (target.matches('img')) {
      gsap.to(target, { opacity: 1, duration: 0.5, onComplete: done })
      return
    }
    if (target.matches('input[type="range"]')) {
      gsap.to(target, { opacity: 0, duration: 0.12, onComplete: done })
      return
    }

    const text = target.textContent.trim()
    if (!text || !isTextTarget(target)) {
      gsap.to(target, { opacity: 1, duration: 0.12, onComplete: done })
      return
    }

    const progress = { value: 0 }
    agent.mode = 'typing'
    agent.element.classList.add('typing')
    gsap.set(target, { opacity: 1, clipPath: 'inset(0 100% 0 0)' })
    const duration = Math.min(1.05, Math.max(0.24, text.length * 0.014))
    gsap.to(progress, {
      value: 1,
      duration,
      ease: 'none',
      onUpdate: () => {
        const visibleRatio = Math.floor(progress.value * text.length) / Math.max(1, text.length)
        target.style.clipPath = `inset(0 ${(1 - visibleRatio) * 100}% 0 0)`
        const rect = targetRect(target)
        agent.x = rect.left + rect.width * visibleRatio
        agent.y = rect.top + rect.height * 0.52
        gsap.set(agent.element, { x: agent.x, y: agent.y })
      },
      onComplete: () => {
        target.style.clipPath = ''
        agent.element.classList.remove('typing')
        if (target.matches('.portfolio-word')) flickerWordmark(target)
        done()
      },
    })
    agent.target = target
    agent.box = null
  }

  function flickerWordmark(element) {
    const sign = gsap.timeline()
    sign.to(element, { opacity: 0.12, duration: 0.07 })
      .to(element, { opacity: 1, duration: 0.08 })
      .to(element, { opacity: 0.35, duration: 0.06 })
      .to(element, { opacity: 1, duration: 0.1 })
    element.querySelectorAll('.sign-letter').forEach((letter, index) => {
      gsap.timeline({ delay: 0.35 + index * 0.11 })
        .to(letter, { opacity: 0, duration: 0.08 })
        .to(letter, { opacity: 1, duration: 0.08 })
    })
  }

  function createBox(target, rect) {
    const box = document.createElement('div')
    box.className = `agent-build-box${target.dataset.buildKind === 'number' ? ' is-number' : ''}`
    box.innerHTML = '<span class="agent-build-dimensions"></span>'
    box.style.left = `${rect.left}px`
    box.style.top = `${rect.top}px`
    box.style.width = '1px'
    box.style.height = '1px'
    cursorLayer.append(box)
    return box
  }

  function getHelpers(target, primary) {
    const extraCount = target.matches('.quote-card') ? 3 : target.dataset.buildKind === 'panel' ? 2 : 0
    const rect = targetRect(target)
    const helpers = agents
      .filter((agent) => agent !== primary && !agent.busy)
      .sort((a, b) => Math.hypot(a.x - rect.left, a.y - rect.top) - Math.hypot(b.x - rect.left, b.y - rect.top))
      .slice(0, extraCount)
    helpers.forEach((agent, index) => {
      agent.busy = true
      agent.helperFor = target
      const positions = [
        [rect.right - 20, rect.top + 2],
        [rect.left + 5, rect.bottom - 25],
        [rect.right - 25, rect.bottom - 25],
      ]
      const [x, y] = positions[index]
      moveAgent(
        agent,
        Math.min(Math.max(x, 0), window.innerWidth - 23),
        Math.min(Math.max(y, 0), window.innerHeight - 28),
        0.3,
      )
    })
    return helpers
  }

  function releaseAgent(agent, target) {
    agent.busy = false
    agent.activeTarget = null
    agent.helperFor = null
    agent.mode = 'idle'
    agent.target = target
    agent.box = null
  }

  function buildTarget(target, agent) {
    const rect = targetRect(target)
    if (!rect.width || !rect.height || !target.getClientRects().length) {
      gsap.set(target, { opacity: 1, clearProps: 'clipPath' })
      updateProgress(target)
      releaseAgent(agent, target)
      pumpQueue()
      maybeComplete()
      return
    }

    const helpers = getHelpers(target, agent)
    const box = createBox(target, rect)
    agent.busy = true
    agent.activeTarget = target
    agent.target = target
    agent.box = box
    const boxSize = { width: 1, height: 1 }
    const drawX = rect.left + Math.min(Math.max(rect.width, 22), 90)
    const drawY = rect.top + Math.min(Math.max(rect.height, 22), 68)

    const timeline = gsap.timeline({
      onComplete: () => {
        if (!target.matches('.hero-banner')) {
          reveal()
          return
        }
        box.remove()
        target.style.clipPath = 'inset(0 0 100% 0)'
        gsap.set(target, { opacity: 1 })
        gsap.to(target, {
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.42,
          ease: 'power2.inOut',
          onUpdate: () => {
            const currentRect = targetRect(target)
            const progress = 1 - Number.parseFloat(getComputedStyle(target).clipPath.match(/[\d.]+%/)?.[0] || '0') / 100
            agent.x = currentRect.left + currentRect.width * progress
            agent.y = currentRect.top + currentRect.height * progress
            gsap.set(agent.element, { x: agent.x, y: agent.y })
          },
          onComplete: () => {
            target.style.clipPath = ''
            reveal()
          },
        })
      },
    })

    function reveal() {
      box.remove()
      const number = numericData(target)
      if (!number) {
        typeText(target, agent, afterReveal)
        return
      }
      gsap.set(target, { opacity: 1 })
      const counter = { value: 0 }
      agent.mode = 'typing'
      agent.element.classList.add('typing')
      gsap.to(counter, {
        value: number.value,
        duration: Math.min(1.15, Math.max(0.45, String(number.value).length * 0.07)),
        ease: 'power2.out',
        onUpdate: () => {
          const value = (Math.floor(counter.value * (10 ** number.decimals)) / (10 ** number.decimals))
            .toFixed(number.decimals)
          const display = `${value}${number.suffix}`
          if (number.node) number.node.textContent = display
          else target.textContent = display
          const numberRect = targetRect(target)
          agent.x = numberRect.left + numberRect.width
          agent.y = numberRect.top + numberRect.height * 0.52
          gsap.set(agent.element, { x: agent.x, y: agent.y })
        },
        onComplete: () => {
          if (number.node) number.node.textContent = number.originalNodeText
          else target.textContent = number.text
          agent.element.classList.remove('typing')
          afterReveal()
        },
      })
    }

    function afterReveal() {
      updateProgress(target)
      helpers.forEach((helper) => releaseAgent(helper, target))
      releaseAgent(agent, target)
      pumpQueue()
      maybeComplete()
    }

    timeline
      .to(agent.element, {
        x: rect.left,
        y: rect.top,
        duration: 0.34,
        ease: 'power2.out',
        onUpdate: () => {
          agent.x = Number(gsap.getProperty(agent.element, 'x'))
          agent.y = Number(gsap.getProperty(agent.element, 'y'))
        },
      }, 0)
      .to(box, { left: rect.left, top: rect.top, duration: 0.34, ease: 'power2.out' }, 0)
      .to(boxSize, {
        width: rect.width,
        height: rect.height,
        duration: 0.28,
        ease: 'power2.out',
        onUpdate: () => {
          box.style.width = `${boxSize.width}px`
          box.style.height = `${boxSize.height}px`
          box.querySelector('.agent-build-dimensions').textContent =
            `${Math.round(boxSize.width)} × ${Math.round(boxSize.height)}`
          if (target.matches('.hero-banner')) {
            agent.x = rect.left + rect.width - boxSize.width
            agent.y = rect.top
          } else {
            agent.x = rect.left + (boxSize.width / Math.max(rect.width, 1)) * (drawX - rect.left)
            agent.y = rect.top + (boxSize.height / Math.max(rect.height, 1)) * (drawY - rect.top)
          }
          gsap.set(agent.element, { x: agent.x, y: agent.y })
        },
      }, 0.34)
      .to(box, { backgroundColor: '#24262B', duration: 0.12 }, 0.52)
  }

  function pumpQueue() {
    if (pumping) return
    pumping = true
    let nextIndex = taskQueue.findIndex((target) => !hasUnbuiltAncestor(target))
    while (nextIndex !== -1) {
      const target = taskQueue[nextIndex]
      if (target.dataset.buildDone === 'true') {
        taskQueue.splice(nextIndex, 1)
        queuedTargets.delete(target)
        nextIndex = taskQueue.findIndex((item) => !hasUnbuiltAncestor(item))
        continue
      }
      const agent = freeAgentFor(target)
      if (!agent) break
      taskQueue.splice(nextIndex, 1)
      queuedTargets.delete(target)
      agent.busy = true
      agent.activeTarget = target
      buildTarget(target, agent)
      nextIndex = taskQueue.findIndex((item) => !hasUnbuiltAncestor(item))
    }
    pumping = false
    updateAgentPositions()
  }

  function maybeComplete() {
    if (completed || completedCount < buildTargets.length || startedSections.size < sectionElements.length) return
    completed = true
    updateToolbar()
    const centerX = window.innerWidth / 2 - 11
    const centerY = window.innerHeight / 2 - 13
    agents.forEach((agent) => {
      agent.busy = true
      agent.element.classList.remove('typing')
      gsap.to(agent.element, {
        x: centerX,
        y: centerY,
        duration: 0.8,
        delay: Math.min(agent.index * 0.012, 0.18),
        ease: 'power3.inOut',
      })
    })
    agents[agents.length - 1].element.classList.add('final-agent')
  }

  function startSection(section) {
    if (startedSections.has(section) || !isAtBuildLine(section, section)) return
    startedSections.add(section)
    addAgents(2)
    buildTargets.forEach((target) => {
      const belongs = section.contains(target)
        || (section.matches('.hero') && target.closest('.site-header'))
      if (!belongs || target.dataset.buildDone === 'true') return
      const rect = targetRect(target)
      if (
        rect.top <= window.innerHeight * 0.8
        || !target.getClientRects().length
        || isAtBuildLine(target, section)
      ) queueTarget(target, false)
    })
    pumpQueue()
    maybeComplete()
  }

  sectionElements.forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: 'clamp(top 80%)',
      onEnter: () => startSection(section),
      onEnterBack: () => startSection(section),
    })
  })

  buildTargets.forEach((target) => {
    if (!targetSections.get(target)) return
    ScrollTrigger.create({
      trigger: target,
      start: 'clamp(top 80%)',
      onEnter: () => queueTarget(target),
      onEnterBack: () => queueTarget(target),
    })
  })

  function resetBuild() {
    completed = false
    completedCount = 0
    taskQueue.length = 0
    queuedTargets.clear()
    startedSections.clear()
    completedTargets.clear()
    buildTargets.forEach((target) => {
      target.dataset.buildDone = 'false'
      target.style.clipPath = ''
      if (target.dataset.buildKind === 'number') {
        const textNode = [...target.childNodes].find((node) =>
          node.nodeType === Node.TEXT_NODE && /^\s*[\d,]+/.test(node.textContent),
        )
        if (textNode && target.dataset.originalNodeText) textNode.textContent = target.dataset.originalNodeText
        else target.textContent = target.dataset.originalText
      }
      gsap.set(target, { opacity: 0, clearProps: 'clipPath' })
    })
    cursorLayer.querySelectorAll('.agent-build-box').forEach((box) => box.remove())
    agents.forEach((agent, index) => {
      gsap.killTweensOf(agent.element)
      agent.busy = false
      agent.target = null
      agent.activeTarget = null
      agent.helperFor = null
      agent.box = null
      agent.mode = 'idle'
      agent.element.classList.remove('typing', 'final-agent')
      agent.x = index % 2 === 0 ? 14 : window.innerWidth - 25
      agent.y = 112 + Math.floor(index / 2) * 42
      gsap.set(agent.element, { x: agent.x, y: agent.y })
    })
    updateToolbar()
    ScrollTrigger.refresh()
  }

  function replayBuild() {
    if (!completed) return
    resetBuild()
    lenis.scrollTo(0, { duration: 0.7 })
    gsap.delayedCall(0.8, () => startSection(heroSection))
  }

  let filmMode = false
  let filmStarted = false
  let filmSweeping = false
  let filmSweepStarted = false
  let filmSweepComplete = false
  let sweepTween
  const heroTargets = buildTargets.filter((target) =>
    heroSection.contains(target) || Boolean(target.closest('.site-header')),
  )

  function startFilm() {
    if (filmMode) return
    filmMode = true
    filmStarted = false
    if (!filmSweepComplete) filmSweepStarted = false
    document.documentElement.classList.add('film-mode')
    if (!startedSections.has(heroSection)) startSection(heroSection)
  }

  function stopFilm() {
    filmMode = false
    filmStarted = false
    filmSweeping = false
    if (sweepTween) sweepTween.kill()
    document.documentElement.classList.remove('film-mode')
  }

  function sweepComparison() {
    if (filmSweepStarted || filmSweepComplete) return
    filmSweepStarted = true
    filmSweeping = true
    compareRange.value = '0'
    compareRange.dispatchEvent(new Event('input', { bubbles: true }))
    const progress = { value: 0 }
    sweepTween = gsap.to(progress, {
      value: 100,
      duration: 3.2,
      ease: 'none',
      onUpdate: () => {
        compareRange.value = String(Math.round(progress.value))
        compareRange.dispatchEvent(new Event('input', { bubbles: true }))
      },
      onComplete: () => {
        filmSweeping = false
        filmSweepComplete = true
        sweepTween = null
      },
    })
  }

  function filmTick(_time, deltaTime) {
    if (!filmMode) return
    if (!filmStarted) {
      if (!heroTargets.every((target) => target.dataset.buildDone === 'true')) return
      filmStarted = true
    }

    const stageRect = compareStage.getBoundingClientRect()
    if (
      !filmSweepStarted
      && compareStage.dataset.buildDone === 'true'
      && stageRect.top < window.innerHeight * 0.82
      && stageRect.bottom > 0
    ) sweepComparison()

    const frameSeconds = Math.min(Math.max(deltaTime / 1000, 0), 0.05)
    const activeWork = taskQueue.length || agents.some((agent) => agent.activeTarget)
    const speed = filmSweeping ? 12 : activeWork ? 110 : 190
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const nextScroll = Math.min(lenis.scroll + speed * frameSeconds, maxScroll)
    if (nextScroll <= lenis.scroll + 0.01 && completed) {
      stopFilm()
      return
    }
    lenis.scrollTo(nextScroll, { immediate: true, force: true })
  }

  function isEditingField(target) {
    return target instanceof HTMLElement
      && (target.isContentEditable || target.matches('input, textarea, select'))
  }

  function handleFilmShortcut(event) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || isEditingField(event.target)) return
    if (event.key.toLowerCase() === 'f') {
      event.preventDefault()
      if (filmMode) stopFilm()
      else startFilm()
    } else if (event.key === 'Escape' && filmMode) {
      stopFilm()
    }
  }

  replayButton.addEventListener('click', replayBuild)
  contactReplayButton.addEventListener('click', replayBuild)
  lenis.on('scroll', () => {
    ScrollTrigger.update()
    updateAgentPositions()
  })
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.add(filmTick)
  gsap.ticker.lagSmoothing(0)
  window.addEventListener('scroll', updateAgentPositions, { passive: true })
  window.addEventListener('resize', updateAgentPositions)
  document.addEventListener('keydown', handleFilmShortcut)
  ScrollTrigger.refresh()
  startSection(heroSection)
  if (new URLSearchParams(window.location.search).has('film')) {
    lenis.scrollTo(0, { immediate: true, force: true })
    startFilm()
  }
}
