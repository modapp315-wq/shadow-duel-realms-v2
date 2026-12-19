import { useEffect, useMemo, useState } from 'react'
import './App.css'

type CardType = 'normal' | 'effect' | 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'link' | 'pendulum' | 'spell' | 'trap'
type Element = 'Oscuridad' | 'Divinidad' | 'Tierra' | 'Fuego' | 'Luz' | 'Agua' | 'Viento'
type SpellSubtype = 'normal' | 'continuous' | 'quick-play' | 'field' | 'equip' | 'ritual'
type TrapSubtype = 'normal' | 'continuous' | 'counter'

type Card = {
  id: number
  name: string
  cardType: CardType
  element: Element
  atk: number
  def: number
  glyph: string
  effect: string
  level?: number
  race?: string
  cardCode?: string
  rarity?: string
  artData?: string
  spellSubtype?: SpellSubtype
  trapSubtype?: TrapSubtype
}

type DuelCard = Card & { boardId: number; position?: 'attack' | 'defense'; faceDown?: boolean }
type SavedCard = Card & { savedKey: string }

type CardDraft = {
  name: string
  cardType: CardType
  element: Element
  level: string
  race: string
  atk: string
  def: string
  effect: string
  cardCode: string
  rarity: string
  artData: string
  spellSubtype: SpellSubtype
  trapSubtype: TrapSubtype
}

type CardLibrary = {
  cards: SavedCard[]
  error: string
}

const CARD_TYPE_LABELS: Record<CardType, string> = {
  normal: 'Monstruo normal',
  effect: 'Monstruo de efecto',
  fusion: 'Monstruo de fusión',
  ritual: 'Monstruo ritual',
  synchro: 'Monstruo de sincronía',
  xyz: 'Monstruo Xyz',
  link: 'Monstruo de enlace',
  pendulum: 'Monstruo péndulo',
  spell: 'Mágica',
  trap: 'Trampa',
}

const SPELL_SUBTYPES: Record<SpellSubtype, { label: string; icon: string }> = {
  normal: { label: 'Mágica normal', icon: '' },
  continuous: { label: 'Mágica continua', icon: '∞' },
  'quick-play': { label: 'Mágica de juego rápido', icon: 'ϟ' },
  field: { label: 'Mágica de campo', icon: '✥' },
  equip: { label: 'Mágica de equipo', icon: '⚔' },
  ritual: { label: 'Mágica de ritual', icon: '♧' },
}

const TRAP_SUBTYPES: Record<TrapSubtype, { label: string; icon: string }> = {
  normal: { label: 'Trampa normal', icon: '' },
  continuous: { label: 'Trampa continua', icon: '∞' },
  counter: { label: 'Trampa de contraefecto', icon: '↗' },
}

const CARD_ELEMENTS: Element[] = ['Oscuridad', 'Divinidad', 'Tierra', 'Fuego', 'Luz', 'Agua', 'Viento']
const LEGACY_CARD_ELEMENTS = ['Sombra']
const ELEMENT_COLORS: Record<Element, string> = {
  Oscuridad: '#7b3fa1',
  Divinidad: '#fff4a8',
  Tierra: '#a66f45',
  Fuego: '#dc3f32',
  Luz: '#ffe36e',
  Agua: '#258fd1',
  Viento: '#42a96b',
}
const ELEMENT_SYMBOLS: Record<Element, string> = {
  Oscuridad: '闇',
  Divinidad: '神',
  Tierra: '地',
  Fuego: '炎',
  Luz: '光',
  Agua: '水',
  Viento: '風',
}
const MONSTER_RACES = [
  'Aqua',
  'Bestia',
  'Bestia alada',
  'Bestia divina',
  'Bestia guerrera',
  'Ciberso',
  'Dinosaurio',
  'Demonio',
  'Dragón',
  'Hada',
  'Ilusión',
  'Insecto',
  'Máquina',
  'Pez',
  'Piro',
  'Planta',
  'Psíquico',
  'Reptil',
  'Roca',
  'Serpiente marina',
  'Trueno',
  'Guerrero',
  'Zombi',
  'Wyrm',
  'Lanzador de conjuros',
  'Dios creador',
] as const
const SPELL_SUBTYPE_KEYS = Object.keys(SPELL_SUBTYPES) as SpellSubtype[]
const TRAP_SUBTYPE_KEYS = Object.keys(TRAP_SUBTYPES) as TrapSubtype[]
const CARD_STORAGE_KEY = 'shadow-custom-cards'

function isMonsterType(cardType: CardType) {
  return cardType !== 'spell' && cardType !== 'trap'
}

function createEmptyDraft(): CardDraft {
  return {
    name: '',
    cardType: 'normal',
    element: 'Luz',
    level: '4',
    race: '',
    atk: '1000',
    def: '1000',
    effect: '',
    cardCode: '',
    rarity: 'Común',
    artData: '',
    spellSubtype: 'normal',
    trapSubtype: 'normal',
  }
}

function normalizeElement(element: string): Element {
  return element === 'Sombra' ? 'Oscuridad' : CARD_ELEMENTS.find(option => option === element) ?? 'Luz'
}

function splitCardCode(code: string) {
  const separatorIndex = code.lastIndexOf('-')
  if (separatorIndex < 0) return { prefix: code, number: '' }
  return { prefix: code.slice(0, separatorIndex), number: code.slice(separatorIndex + 1) }
}

function isSavedCard(value: unknown): value is SavedCard {
  if (!value || typeof value !== 'object') return false
  const card = value as Record<string, unknown>
  return typeof card.savedKey === 'string'
    && typeof card.name === 'string'
    && typeof card.cardType === 'string'
    && Object.hasOwn(CARD_TYPE_LABELS, card.cardType)
    && typeof card.element === 'string'
    && (CARD_ELEMENTS.some(element => element === card.element) || LEGACY_CARD_ELEMENTS.some(element => element === card.element))
    && typeof card.atk === 'number'
    && typeof card.def === 'number'
    && typeof card.effect === 'string'
    && typeof card.glyph === 'string'
    && (card.artData === undefined || typeof card.artData === 'string')
    && (card.spellSubtype === undefined || SPELL_SUBTYPE_KEYS.some(subtype => subtype === card.spellSubtype))
    && (card.trapSubtype === undefined || TRAP_SUBTYPE_KEYS.some(subtype => subtype === card.trapSubtype))
    && (card.trapSubtype === undefined || TRAP_SUBTYPE_KEYS.some(subtype => subtype === card.trapSubtype))
}

function loadCardLibrary(): CardLibrary {
  try {
    const serialized = localStorage.getItem(CARD_STORAGE_KEY)
    if (!serialized) return { cards: [], error: '' }
    const parsed: unknown = JSON.parse(serialized)
    if (!Array.isArray(parsed) || !parsed.every(isSavedCard)) {
      throw new Error('El archivo local de cartas tiene un formato no válido.')
    }
    return { cards: parsed.map(card => ({ ...card, element: normalizeElement(card.element) })), error: '' }
  } catch (error) {
    console.error('No se pudieron cargar las cartas guardadas.', error)
    return { cards: [], error: 'No se pudieron cargar las cartas guardadas de este navegador.' }
  }
}

function resizeCardArt(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen.'))
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('La imagen debe pesar menos de 15 MB.'))
      return
    }

    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      try {
        const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('No se pudo preparar la ilustración en este navegador.'))
          return
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      } catch (error) {
        reject(error instanceof Error ? error : new Error('No se pudo procesar la ilustración.'))
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('No se pudo abrir la imagen seleccionada.'))
    }
    image.src = objectUrl
  })
}

const CARD_POOL: Card[] = [
  { id: 1, name: 'Leon del Alba', cardType: 'effect', element: 'Luz', atk: 1800, def: 1400, glyph: '☀', effect: '+300 ATQ contra Oscuridad' },
  { id: 2, name: 'Dragon Carbon', cardType: 'normal', element: 'Fuego', atk: 2100, def: 1100, glyph: '◆', effect: 'Un antiguo guardian de las llamas.' },
  { id: 3, name: 'Serpiente Niebla', cardType: 'normal', element: 'Agua', atk: 1500, def: 1600, glyph: '◈', effect: 'Se desliza entre la bruma del valle.' },
  { id: 4, name: 'Golem del Valle', cardType: 'normal', element: 'Tierra', atk: 1700, def: 2200, glyph: '▲', effect: 'Protector de las ruinas olvidadas.' },
  { id: 5, name: 'Cuervo Eclipse', cardType: 'normal', element: 'Oscuridad', atk: 1900, def: 1200, glyph: '◉', effect: 'Su vuelo anuncia la noche.' },
  { id: 6, name: 'Halcon Celeste', cardType: 'normal', element: 'Viento', atk: 1600, def: 1300, glyph: '✦', effect: 'Vigila los cielos del reino.' },
  { id: 7, name: 'Fenix Ceniza', cardType: 'normal', element: 'Fuego', atk: 2400, def: 1000, glyph: '♨', effect: 'Renace entre brasas antiguas.' },
  { id: 8, name: 'Tortuga de Cristal', cardType: 'normal', element: 'Agua', atk: 1200, def: 2500, glyph: '❖', effect: 'Su caparazon refleja la luz.' },
  { id: 9, name: 'Cupula Solar', cardType: 'spell', element: 'Luz', atk: 0, def: 0, glyph: '☼', effect: 'Obtén 500 LP' },
  { id: 10, name: 'Tormenta del Norte', cardType: 'spell', element: 'Viento', atk: 0, def: 0, glyph: '≋', effect: 'Inflige 400 al rival' },
]

const CAMPAIGN = [
  { name: 'La Pradera Antigua', enemy: 'Kael', reward: 100, stars: 1 },
  { name: 'Las Catacumbas', enemy: 'Nyx', reward: 150, stars: 2 },
  { name: 'Templo de Ceniza', enemy: 'Varek', reward: 220, stars: 3 },
  { name: 'La Corona del Vacío', enemy: 'Mordran', reward: 300, stars: 4 },
]
const RIVAL_PORTRAITS = ['🧝', '🦇', '🧙', '👹']

function makeDeck(prefix: number): DuelCard[] {
  const cards = [...CARD_POOL].sort(() => Math.random() - 0.5).slice(0, 7)
  return cards.map((card, index) => ({ ...card, boardId: prefix * 100 + index }))
}

function CardView({ card, onClick, compact = false, fullSize = false, faceDown = false, disabled = false }: { card: DuelCard | Card; onClick?: () => void; compact?: boolean; fullSize?: boolean; faceDown?: boolean; disabled?: boolean }) {
  if (faceDown) {
    return <button aria-label="Carta boca abajo" className={`card card-back ${compact ? 'compact' : ''}`} disabled={disabled} onClick={onClick} type="button" />
  }

  const isMonster = isMonsterType(card.cardType)
  const stars = card.level ?? Math.max(1, Math.ceil(card.atk / 700))
  const elementSymbols = ELEMENT_SYMBOLS
  const spellSubtype = card.spellSubtype ?? 'normal'
  const spellInfo = SPELL_SUBTYPES[spellSubtype]
  const trapSubtype = card.trapSubtype ?? 'normal'
  const trapInfo = TRAP_SUBTYPES[trapSubtype]
  const typeDescription = card.cardType === 'spell'
    ? spellInfo.label
    : card.cardType === 'trap'
      ? trapInfo.label
      : CARD_TYPE_LABELS[card.cardType]

  return (
    <button className={`card card-${card.cardType} ${card.cardType === 'spell' ? `spell-${spellSubtype}` : ''} ${card.cardType === 'trap' ? `trap-${trapSubtype}` : ''} ${compact ? 'compact' : ''} ${fullSize ? 'full-size' : ''} element-${card.element.toLowerCase()}`} disabled={disabled} onClick={onClick} type="button">
      <span className="card-heading">
        <span className="card-name">{card.name}</span>
        {isMonster && <span className="card-element" aria-label={card.element} title={card.element}>{elementSymbols[card.element]}</span>}
        {card.cardType === 'spell' && spellInfo.icon && <span className="card-kind" aria-label={spellInfo.label} title={spellInfo.label}>{spellInfo.icon}</span>}
        {card.cardType === 'trap' && trapInfo.icon && <span className="card-kind" aria-label={trapInfo.label} title={trapInfo.label}>{trapInfo.icon}</span>}
      </span>
      {isMonster && <span className="card-stars" aria-label={`${stars} estrellas`}>{Array.from({ length: stars }, (_, index) => <i key={index}>★</i>)}</span>}
      <span className="card-art">{card.artData ? <img src={card.artData} alt={`Ilustración de ${card.name}`} /> : <b>{card.glyph}</b>}</span>
      <span className="card-code">{card.cardCode || 'SHADOW REALMS'} · {(isMonster ? card.rarity || 'Común' : typeDescription).toUpperCase()}</span>
      <span className="card-description">
        <b>[{isMonster ? card.race || 'Guardián' : typeDescription.toUpperCase()}]</b>
        <span>{card.effect}</span>
        {isMonster && <em>ATQ/{card.atk} · DEF/{card.def}</em>}
      </span>
    </button>
  )
}

export default App

function App() {
  const [screen, setScreen] = useState<'menu' | 'campaign' | 'duel' | 'editor'>('menu')
  const [stage, setStage] = useState(0)
  const [playerLp, setPlayerLp] = useState(8000)
  const [enemyLp, setEnemyLp] = useState(8000)
  const [turn, setTurn] = useState<'player' | 'enemy'>('player')
  const [phase, setPhase] = useState<'Preparación' | 'Batalla'>('Preparación')
  const [playerHand, setPlayerHand] = useState<DuelCard[]>([])
  const [enemyHand, setEnemyHand] = useState<DuelCard[]>([])
  const [playerField, setPlayerField] = useState<DuelCard[]>([])
  const [enemyField, setEnemyField] = useState<DuelCard[]>([])
  const [playerBackrow, setPlayerBackrow] = useState<DuelCard[]>([])
  const [enemyBackrow, setEnemyBackrow] = useState<DuelCard[]>([])
  const [playerGraveyard, setPlayerGraveyard] = useState<DuelCard[]>([])
  const [enemyGraveyard, setEnemyGraveyard] = useState<DuelCard[]>([])
  const [, setPlayerDeck] = useState<DuelCard[]>([])
  const [summonedThisTurn, setSummonedThisTurn] = useState(false)
  const [enemySummonedThisTurn, setEnemySummonedThisTurn] = useState(false)
  const [attackedCardIds, setAttackedCardIds] = useState<number[]>([])
  const [pendingSummon, setPendingSummon] = useState<DuelCard | null>(null)
  const [log, setLog] = useState('La partida ha comenzado.')
  const [progress, setProgress] = useState(() => Number(localStorage.getItem('shadow-progress') || 0))
  const [coins, setCoins] = useState(() => Number(localStorage.getItem('shadow-coins') || 300))
  const [cardLibrary, setCardLibrary] = useState<CardLibrary>(loadCardLibrary)
  const savedCards = cardLibrary.cards
  const [selectedCard, setSelectedCard] = useState<SavedCard | null>(null)
  const [draft, setDraft] = useState<CardDraft>(createEmptyDraft)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editorError, setEditorError] = useState(cardLibrary.error)
  const [editorNotice, setEditorNotice] = useState('')

  const winner = useMemo(() => {
    if (playerLp <= 0) return 'enemy'
    if (enemyLp <= 0) return 'player'
    return null
  }, [playerLp, enemyLp])

  useEffect(() => {
    if (!selectedCard) return

    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedCard(null)
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [selectedCard])

  useEffect(() => {
    if (!import.meta.env.PROD) return

    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}version.json?check=${Date.now()}`, {
          cache: 'no-store',
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const payload: { version?: unknown } = await response.json()
        if (typeof payload.version === 'string' && payload.version !== __GAME_BUILD_ID__) {
          window.location.reload()
        }
      } catch (error) {
        console.warn('No se pudo comprobar si hay una nueva versión del juego.', error)
      }
    }, 15_000)

    return () => window.clearInterval(interval)
  }, [])

  function persistSavedCards(nextCards: SavedCard[]) {
    try {
      localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(nextCards))
      setCardLibrary({ cards: nextCards, error: '' })
      setEditorError('')
      return true
    } catch (error) {
      console.error('No se pudieron guardar las cartas.', error)
      setEditorError('No se pudieron guardar las cartas. Puede que el almacenamiento del navegador esté lleno.')
      return false
    }
  }

  async function handleArtUpload(file?: File) {
    if (!file) return
    try {
      const artData = await resizeCardArt(file)
      setDraft(current => ({ ...current, artData }))
      setEditorError('')
    } catch (error) {
      console.error('No se pudo cargar la ilustración.', error)
      setEditorError(error instanceof Error ? error.message : 'No se pudo cargar la ilustración.')
    }
  }

  function saveDraft() {
    const name = draft.name.trim()
    const effect = draft.effect.trim()
    if (!name || !effect) {
      setEditorError('Completa el nombre y la descripción de la carta.')
      return
    }

    const monster = isMonsterType(draft.cardType)
    if (monster && !draft.race.trim()) {
      setEditorError('Escribe un tipo de criatura.')
      return
    }

    const cardCode = draft.cardCode.trim()
    const { prefix, number } = splitCardCode(cardCode)
    if (cardCode.includes('-') && (!/^[a-z]+$/i.test(prefix) || !/^\d+$/.test(number))) {
      setEditorError('El código debe tener letras en la primera parte y números después del guion.')
      return
    }

    const atk = monster ? Number(draft.atk) : 0
    const def = monster ? Number(draft.def) : 0
    const level = monster ? Number(draft.level) : 0
    if (monster && (!Number.isInteger(atk) || atk < 0 || !Number.isInteger(def) || def < 0 || !Number.isInteger(level) || level < 1 || level > 12)) {
      setEditorError('ATQ y DEF deben ser números válidos; el nivel debe estar entre 1 y 12.')
      return
    }

    const previous = editingKey ? savedCards.find(card => card.savedKey === editingKey) : undefined
    const card: SavedCard = {
      id: previous?.id ?? Date.now(),
      savedKey: editingKey ?? crypto.randomUUID(),
      name,
      cardType: draft.cardType,
      element: draft.element,
      atk,
      def,
      level,
      race: monster
        ? draft.race.trim() || 'Guardián'
        : draft.cardType === 'spell'
          ? SPELL_SUBTYPES[draft.spellSubtype].label
          : TRAP_SUBTYPES[draft.trapSubtype].label,
      effect,
      glyph: previous?.glyph ?? '✦',
      cardCode: cardCode || `SR-${String(savedCards.length + 1).padStart(4, '0')}`,
      rarity: draft.rarity,
      artData: draft.artData || undefined,
      spellSubtype: draft.cardType === 'spell' ? draft.spellSubtype : undefined,
      trapSubtype: draft.cardType === 'trap' ? draft.trapSubtype : undefined,
    }
    const nextCards = previous
      ? savedCards.map(saved => saved.savedKey === card.savedKey ? card : saved)
      : [...savedCards, card]

    if (persistSavedCards(nextCards)) {
      setDraft(createEmptyDraft())
      setEditingKey(null)
      setEditorNotice(previous ? 'Carta actualizada y guardada en este navegador.' : 'Carta creada y guardada en este navegador.')
    }
  }

  function editSavedCard(card: SavedCard) {
    setDraft({
      name: card.name,
      cardType: card.cardType,
      element: normalizeElement(card.element),
      level: String(card.level ?? 1),
      race: isMonsterType(card.cardType)
        ? card.race?.trim() || ''
        : '',
      atk: String(card.atk),
      def: String(card.def),
      effect: card.effect,
      cardCode: card.cardCode ?? '',
      rarity: card.rarity ?? 'Común',
      artData: card.artData ?? '',
      spellSubtype: card.spellSubtype ?? 'normal',
      trapSubtype: card.trapSubtype ?? 'normal',
    })
    setEditingKey(card.savedKey)
    setEditorError('')
    setEditorNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function deleteSavedCard(card: SavedCard) {
    if (!window.confirm(`¿Eliminar la carta "${card.name}" de este navegador?`)) return
    const nextCards = savedCards.filter(saved => saved.savedKey !== card.savedKey)
    if (persistSavedCards(nextCards)) setEditorNotice('Carta eliminada.')
  }

  function resetDraft() {
    setDraft(createEmptyDraft())
    setEditingKey(null)
    setEditorError('')
    setEditorNotice('')
  }

  const draftPreview: Card = {
    id: 0,
    name: draft.name.trim() || 'Nombre de la carta',
    cardType: draft.cardType,
    element: draft.element,
    atk: isMonsterType(draft.cardType) ? Number(draft.atk) || 0 : 0,
    def: isMonsterType(draft.cardType) ? Number(draft.def) || 0 : 0,
    level: isMonsterType(draft.cardType) ? Number(draft.level) || 1 : 0,
    race: isMonsterType(draft.cardType)
      ? draft.race.trim() || 'Tipo de criatura'
      : draft.cardType === 'spell'
        ? SPELL_SUBTYPES[draft.spellSubtype].label
        : draft.race || 'Trampa normal',
    effect: draft.effect.trim() || 'La descripción y los efectos aparecerán aquí.',
    glyph: '✦',
    cardCode: draft.cardCode.trim() || 'SR-PREVIEW',
    rarity: draft.rarity,
    artData: draft.artData || undefined,
    spellSubtype: draft.spellSubtype,
    trapSubtype: draft.trapSubtype,
  }

  function startDuel(index = stage) {
    setStage(index)
    setPlayerLp(8000)
    setEnemyLp(8000)
    setTurn('player')
    setPhase('Preparación')
    const deck = makeDeck(1)
    setPlayerDeck(deck.slice(5))
    setPlayerHand(deck.slice(0, 5))
    const enemyDeck = makeDeck(2)
    setEnemyHand(enemyDeck.slice(0, 5))
    setPlayerField([])
    setEnemyField([])
    setPlayerBackrow([])
    setEnemyBackrow([])
    setPlayerGraveyard([])
    setEnemyGraveyard([])
    setSummonedThisTurn(false)
    setEnemySummonedThisTurn(false)
    setAttackedCardIds([])
    setPendingSummon(null)
    setLog('Turno de preparación. Invoca a tus guardianes.')
    setScreen('duel')
  }

  function summon(card: DuelCard) {
    if (turn !== 'player' || phase !== 'Preparación' || !isMonsterType(card.cardType)) return
    if (summonedThisTurn) {
      setLog('Ya invocaste un monstruo este turno.')
      return
    }
    if (playerField.length >= 5) {
      setLog('Tus cinco espacios de monstruos están ocupados.')
      return
    }
    setPendingSummon(card)
  }

  function completeSummon(position: 'attack' | 'defense') {
    if (!pendingSummon || turn !== 'player' || phase !== 'Preparación' || summonedThisTurn || playerField.length >= 5) return
    const card = { ...pendingSummon, position, faceDown: position === 'defense' }
    setPlayerField(current => [...current, card])
    setPlayerHand(current => current.filter(item => item.boardId !== card.boardId))
    setSummonedThisTurn(true)
    setPendingSummon(null)
    setLog(`${card.name} fue invocado en posición de ${position === 'attack' ? 'ataque, boca arriba' : 'defensa, boca abajo'}.`)
  }

  function setBackrow(card: DuelCard) {
    if (turn !== 'player' || phase !== 'Preparación' || isMonsterType(card.cardType)) return
    if (playerBackrow.length >= 5) {
      setLog('Tus cinco espacios de mágicas y trampas están ocupados.')
      return
    }
    setPlayerBackrow(current => [...current, { ...card, faceDown: true }])
    setPlayerHand(current => current.filter(item => item.boardId !== card.boardId))
    setLog(`${card.name} fue colocada boca abajo en la zona de mágicas y trampas.`)
  }

  function activateBackrow(card: DuelCard, owner: 'player' | 'enemy') {
    if (owner !== 'player' || winner) return
    if (turn !== 'player' && card.cardType !== 'trap') return
    if (turn === 'player' && phase !== 'Preparación' && phase !== 'Batalla') return

    setPlayerBackrow(current => current.filter(item => item.boardId !== card.boardId))
    setPlayerGraveyard(current => [...current, card])
    if (card.name === 'Cupula Solar') {
      setPlayerLp(value => Math.min(8000, value + 500))
      setLog('Cúpula Solar restauró 500 LP y fue al cementerio.')
    } else if (card.name === 'Tormenta del Norte') {
      setEnemyLp(value => Math.max(0, value - 400))
      setLog('Tormenta del Norte infligió 400 puntos y fue al cementerio.')
    } else {
      setLog(`${card.name} se activó: ${card.effect}`)
    }
  }

  function playerAttack(attacker: DuelCard) {
    if (turn !== 'player' || phase !== 'Batalla' || attacker.position !== 'attack' || attackedCardIds.includes(attacker.boardId)) return
    setAttackedCardIds(current => [...current, attacker.boardId])
    if (enemyField.length === 0) {
      const damage = attacker.atk + (attacker.element === 'Luz' ? 100 : 0)
      setEnemyLp(value => Math.max(0, value - damage))
      setLog(`${attacker.name} infligió ${damage} puntos directos.`)
      return
    }
    const defender = enemyField[0]
    const attack = attacker.element === 'Luz' && defender.element === 'Oscuridad' ? attacker.atk + 300 : attacker.atk
    const defenderPosition = defender.position ?? 'attack'
    const defense = defenderPosition === 'attack' ? defender.atk : defender.def
    if (attack > defense) {
      setEnemyField(current => current.filter(card => card.boardId !== defender.boardId))
      setEnemyGraveyard(current => [...current, defender])
      if (defenderPosition === 'attack') setEnemyLp(value => Math.max(0, value - (attack - defense)))
      setLog(`${attacker.name} destruyó a ${defender.name}.`)
    } else if (attack < defense && defenderPosition === 'attack') {
      setPlayerField(current => current.filter(card => card.boardId !== attacker.boardId))
      setPlayerGraveyard(current => [...current, attacker])
      setPlayerLp(value => Math.max(0, value - (defense - attack)))
      setLog(`${attacker.name} fue destruido por ${defender.name}.`)
    } else if (attack === defense && defenderPosition === 'attack') {
      setPlayerField(current => current.filter(card => card.boardId !== attacker.boardId))
      setEnemyField(current => current.filter(card => card.boardId !== defender.boardId))
      setPlayerGraveyard(current => [...current, attacker])
      setEnemyGraveyard(current => [...current, defender])
      setLog(`Ambos monstruos fueron destruidos en el combate.`)
    } else {
      setLog(`${defender.name} resistió el ataque sin ser destruido.`)
    }
  }

  function endTurn() {
    if (turn !== 'player' || winner) return
    setTurn('enemy')
    setPhase('Preparación')
    setEnemySummonedThisTurn(false)
    setAttackedCardIds([])
  }

  useEffect(() => {
    if (turn !== 'enemy' || winner) return
    const timer = window.setTimeout(() => {
      const nextEnemyHand = [...enemyHand]
      const nextEnemyField = [...enemyField]
      const nextEnemyBackrow = [...enemyBackrow]
      const nextEnemyGraveyard = [...enemyGraveyard]
      const nextPlayerField = [...playerField]
      const nextPlayerGraveyard = [...playerGraveyard]
      const summoned = !enemySummonedThisTurn && nextEnemyField.length < 5
        ? nextEnemyHand.find(card => isMonsterType(card.cardType))
        : undefined
      if (summoned) {
        nextEnemyField.push({ ...summoned, position: 'attack', faceDown: false })
        nextEnemyHand.splice(nextEnemyHand.findIndex(card => card.boardId === summoned.boardId), 1)
      }

      const backrowCard = nextEnemyHand.find(card => !isMonsterType(card.cardType))
      if (backrowCard && nextEnemyBackrow.length < 5) {
        nextEnemyBackrow.push({ ...backrowCard, faceDown: true })
        nextEnemyHand.splice(nextEnemyHand.findIndex(card => card.boardId === backrowCard.boardId), 1)
      }

      let remainingPlayerLp = playerLp
      const attackers = nextEnemyField.filter(card => card.position !== 'defense')
      attackers.forEach(attacker => {
        const defender = nextPlayerField[0]
        if (!defender) {
          remainingPlayerLp = Math.max(0, remainingPlayerLp - attacker.atk)
          setLog(`${CAMPAIGN[stage].enemy} atacó directamente con ${attacker.name} por ${attacker.atk}.`)
          return
        }
        const defenderPosition = defender.position ?? 'attack'
        const defense = defenderPosition === 'attack' ? defender.atk : defender.def
        if (attacker.atk > defense) {
          nextPlayerField.shift()
          nextPlayerGraveyard.push(defender)
          if (defenderPosition === 'attack') remainingPlayerLp = Math.max(0, remainingPlayerLp - (attacker.atk - defense))
          setLog(`${attacker.name} destruyó a ${defender.name}.`)
        } else if (attacker.atk < defense && defenderPosition === 'attack') {
          nextEnemyField.splice(nextEnemyField.findIndex(card => card.boardId === attacker.boardId), 1)
          nextEnemyGraveyard.push(attacker)
          remainingPlayerLp = Math.max(0, remainingPlayerLp - (defense - attacker.atk))
          setLog(`${defender.name} destruyó a ${attacker.name}.`)
        } else if (attacker.atk === defense && defenderPosition === 'attack') {
          nextPlayerField.shift()
          nextPlayerGraveyard.push(defender)
          nextEnemyField.splice(nextEnemyField.findIndex(card => card.boardId === attacker.boardId), 1)
          nextEnemyGraveyard.push(attacker)
          setLog(`Ambos monstruos fueron destruidos en el combate.`)
        }
      })

      setEnemyHand(nextEnemyHand)
      setEnemyField(nextEnemyField)
      setEnemyBackrow(nextEnemyBackrow)
      setEnemyGraveyard(nextEnemyGraveyard)
      setPlayerField(nextPlayerField)
      setPlayerGraveyard(nextPlayerGraveyard)
      setPlayerLp(remainingPlayerLp)
      setTurn('player')
      setPhase('Preparación')
      setSummonedThisTurn(false)
      setEnemySummonedThisTurn(true)
      setAttackedCardIds([])
      setPlayerDeck(current => {
        if (current.length === 0) return current
        const [next, ...rest] = current
        setPlayerHand(hand => [...hand, next])
        return rest
      })
      if (attackers.length === 0) setLog(`${CAMPAIGN[stage].enemy} pasó sin atacar.`)
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [turn, winner, enemyHand, enemyField, enemyBackrow, enemyGraveyard, playerField, playerGraveyard, playerLp, enemySummonedThisTurn, stage])

  useEffect(() => {
    if (!winner) return
    if (winner === 'player') {
      const nextProgress = Math.max(progress, stage + 1)
      const earned = CAMPAIGN[stage].reward
      setProgress(nextProgress)
      setCoins(value => value + earned)
      localStorage.setItem('shadow-progress', String(nextProgress))
      localStorage.setItem('shadow-coins', String(coins + earned))
      setLog(`Victoria. Ganaste ${earned} monedas.`)
    } else {
      setLog('Has sido derrotado. Cambia tu estrategia e intenta de nuevo.')
    }
  }, [winner])

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setScreen('menu')} type="button">
          <span className="brand-mark">✦</span>
          <span><b>SHADOW</b><i>DUEL REALMS</i></span>
        </button>
        <div className="wallet"><span>◈</span><b>{coins}</b></div>
        <button className="profile" type="button">P</button>
      </header>

      {screen === 'menu' && (
        <section className="menu-screen">
          <div className="menu-copy">
            <p className="eyebrow">TEMPORADA I · LA ERA DEL DESPERTAR</p>
            <h1>El poder<br />de las sombras</h1>
            <p className="subtitle">Invoca guardianes ancestrales, domina los elementos y reclama los sellos perdidos.</p>
            <div className="menu-actions">
              <button className="primary-button" onClick={() => setScreen('campaign')} type="button">ENTRAR AL MUNDO</button>
              <button className="secondary-button" onClick={() => startDuel(0)} type="button">DUELAR AHORA</button>
              <button className="secondary-button editor-entry" onClick={() => { resetDraft(); setScreen('editor') }} type="button">CREADOR DE CARTAS</button>
            </div>
          </div>
          <div className="hero-card">
            <div className="moon"></div><div className="hero-dragon">◆</div>
            <div className="hero-name"><span>GUARDIAN LEGENDARIO</span><b>Dragon de la Noche</b></div>
          </div>
        </section>
      )}

      {screen === 'campaign' && (
        <section className="campaign-screen">
          <div className="section-heading">
            <div><p className="eyebrow">MODO CAMPANA</p><h2>El Camino de los Sellos</h2></div>
            <span>{progress}/{CAMPAIGN.length} sellos</span>
          </div>
          <div className="campaign-grid">
            {CAMPAIGN.map((mission, index) => {
              const locked = index > progress
              return (
                <button className={`mission-card ${locked ? 'locked' : ''}`} key={mission.name}
                  onClick={() => !locked && startDuel(index)} type="button">
                  <div className="mission-number">{locked ? '🔒' : `0${index + 1}`}</div>
                  <div className="mission-art">{['◇', '♜', '▲', '☾'][index]}</div>
                  <div className="mission-body">
                    <span>Duelista · {mission.enemy}</span><h3>{mission.name}</h3>
                    <div className="mission-reward"><b>◈ {mission.reward}</b><i>{'★'.repeat(mission.stars)}</i></div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {screen === 'editor' && (
        <section className="editor-screen">
          <div className="section-heading editor-heading">
            <div><p className="eyebrow">TALLER PERSONAL</p><h2>Creador de cartas</h2></div>
            <button className="secondary-button" onClick={() => setScreen('menu')} type="button">← VOLVER AL MENÚ</button>
          </div>

          <div className="editor-layout">
            <form className="editor-form" onSubmit={event => { event.preventDefault(); saveDraft() }}>
              <div className="editor-form-title">
                <div><h3>{editingKey ? 'Editar carta' : 'Crear una carta'}</h3><p>Los cambios se guardan en este navegador.</p></div>
                <button className="editor-reset" onClick={resetDraft} type="button">NUEVA</button>
              </div>
              <div className="editor-fields">
                <label>Nombre de la carta
                  <input value={draft.name} maxLength={36} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} placeholder="Ej. Guardián del crepúsculo" required />
                </label>
                <label>Tipo de carta
                  <select value={draft.cardType} onChange={event => setDraft(current => {
                    const cardType = event.target.value as CardType
                    return { ...current, cardType, race: '' }
                  })}>
                    {(Object.keys(CARD_TYPE_LABELS) as CardType[]).map(type => <option key={type} value={type}>{CARD_TYPE_LABELS[type]}</option>)}
                  </select>
                </label>
                {draft.cardType === 'spell' ? (
                  <label>Tipo de mágica
                    <select value={draft.spellSubtype} onChange={event => setDraft(current => ({ ...current, spellSubtype: event.target.value as SpellSubtype }))}>
                      {SPELL_SUBTYPE_KEYS.map(subtype => <option key={subtype} value={subtype}>{SPELL_SUBTYPES[subtype].label}</option>)}
                    </select>
                  </label>
                ) : draft.cardType === 'trap' ? (
                  <label>Tipo de trampa
                    <select value={draft.trapSubtype} onChange={event => setDraft(current => ({ ...current, trapSubtype: event.target.value as TrapSubtype }))}>
                      {TRAP_SUBTYPE_KEYS.map(subtype => <option key={subtype} value={subtype}>{TRAP_SUBTYPES[subtype].label}</option>)}
                    </select>
                  </label>
                ) : (
                  <>
                    <label className="attribute-field">
                      <span className="attribute-label">Atributo</span>
                      <span className="attribute-picker">
                        <i style={{ background: ELEMENT_COLORS[draft.element] }} aria-hidden="true" />
                        <select value={draft.element} onChange={event => setDraft(current => ({ ...current, element: event.target.value as Element }))}>
                          {CARD_ELEMENTS.map(element => <option key={element} value={element}>{ELEMENT_SYMBOLS[element]} {element.toUpperCase()}</option>)}
                        </select>
                      </span>
                    </label>
                    <label>Tipo de criatura
                      <input
                        value={draft.race}
                        list="monster-races"
                        onChange={event => setDraft(current => ({ ...current, race: event.target.value }))}
                        placeholder="Ej. Dragón, Guerrero, Hada..."
                        required
                      />
                      <datalist id="monster-races">
                        {MONSTER_RACES.map(race => <option key={race} value={race} />)}
                      </datalist>
                    </label>
                  </>
                )}
                {isMonsterType(draft.cardType) && (
                  <>
                    <label>Nivel
                      <select value={draft.level} onChange={event => setDraft(current => ({ ...current, level: event.target.value }))}>
                        {Array.from({ length: 12 }, (_, index) => String(index + 1)).map(level => <option key={level} value={level}>{level}</option>)}
                      </select>
                    </label>
                    <label>Rareza
                      <select value={draft.rarity} onChange={event => setDraft(current => ({ ...current, rarity: event.target.value }))}>
                        {['Común', 'Poco común', 'Rara', 'Épica', 'Legendaria'].map(rarity => <option key={rarity} value={rarity}>{rarity}</option>)}
                      </select>
                    </label>
                    <label>ATQ
                      <input type="number" min="0" max="99999" step="50" value={draft.atk} onChange={event => setDraft(current => ({ ...current, atk: event.target.value }))} />
                    </label>
                    <label>DEF
                      <input type="number" min="0" max="99999" step="50" value={draft.def} onChange={event => setDraft(current => ({ ...current, def: event.target.value }))} />
                    </label>
                  </>
                )}
                <div className="editor-code-group editor-wide">
                  <label>Letras del código
                    <input
                      value={splitCardCode(draft.cardCode).prefix}
                      maxLength={8}
                      onChange={event => setDraft(current => {
                        const { number } = splitCardCode(current.cardCode)
                        return { ...current, cardCode: `${event.target.value}-${number}` }
                      })}
                      placeholder="SR"
                      title="Usa solo letras."
                    />
                  </label>
                  <span aria-hidden="true">-</span>
                  <label>Números del código
                    <input
                      value={splitCardCode(draft.cardCode).number}
                      maxLength={8}
                      inputMode="numeric"
                      onChange={event => setDraft(current => {
                        const { prefix } = splitCardCode(current.cardCode)
                        return { ...current, cardCode: `${prefix}-${event.target.value}` }
                      })}
                      placeholder="0001"
                      title="Usa solo números."
                    />
                  </label>
                </div>
                <label className="editor-wide">Descripción / efecto
                  <textarea value={draft.effect} rows={6} onChange={event => setDraft(current => ({ ...current, effect: event.target.value }))} placeholder="Escribe aquí la descripción o el efecto de la carta." required />
                </label>
                <label className="editor-wide">Ilustración
                  <input type="file" accept="image/*" onChange={event => void handleArtUpload(event.currentTarget.files?.[0])} />
                  <small>Imágenes hasta 15 MB; se optimizan para guardarse localmente.</small>
                  {draft.artData && <button className="remove-art" onClick={() => setDraft(current => ({ ...current, artData: '' }))} type="button">Quitar ilustración</button>}
                </label>
              </div>
              {editorError && <p className="editor-message error" role="alert">{editorError}</p>}
              {editorNotice && <p className="editor-message success" role="status">{editorNotice}</p>}
              <button className="primary-button save-card-button" type="submit">{editingKey ? 'GUARDAR CAMBIOS' : 'GUARDAR CARTA'}</button>
            </form>

            <aside className="editor-preview">
              <p className="eyebrow">VISTA PREVIA</p>
              <CardView card={draftPreview} />
              <span>La vista se actualiza al editar los campos.</span>
            </aside>
          </div>

          <section className="saved-cards">
            <div className="saved-heading"><div><p className="eyebrow">TU COLECCIÓN</p><h3>Cartas guardadas <span>{savedCards.length}</span></h3></div></div>
            {savedCards.length === 0
              ? <p className="empty-collection">Todavía no has guardado cartas. Crea una arriba para verla aquí.</p>
              : <div className="saved-grid">
                {savedCards.map(card => (
                  <article className="saved-card" key={card.savedKey}>
                    <CardView card={card} onClick={() => setSelectedCard(card)} />
                    <div className="saved-card-actions">
                      <button type="button" onClick={() => editSavedCard(card)}>EDITAR</button>
                      <button type="button" onClick={() => deleteSavedCard(card)}>ELIMINAR</button>
                    </div>
                  </article>
                ))}
              </div>}
          </section>
        </section>
      )}

      {screen === 'editor' && selectedCard && (
        <div
          className="card-lightbox"
          onClick={event => {
            if (event.target === event.currentTarget) setSelectedCard(null)
          }}
        >
          <section className="card-lightbox-content" role="dialog" aria-modal="true" aria-labelledby="card-lightbox-title">
            <div className="card-lightbox-heading">
              <div><p className="eyebrow">VISTA AMPLIADA</p><h2 id="card-lightbox-title">{selectedCard.name}</h2></div>
              <button type="button" className="card-lightbox-close" onClick={() => setSelectedCard(null)} aria-label="Cerrar carta ampliada">×</button>
            </div>
            <CardView card={selectedCard} fullSize />
          </section>
        </div>
      )}

      {screen === 'duel' && (
        <section className="duel-screen">
          <aside className="duel-sidebar">
            <button onClick={() => setScreen('campaign')} type="button">← CAMPAÑA</button>
            <p>DESAFÍO</p><h3>{CAMPAIGN[stage].name}</h3>
            <div className="duelist"><div className="avatar" aria-hidden="true">{RIVAL_PORTRAITS[stage]}</div>
              <div><span>RIVAL</span><b>{CAMPAIGN[stage].enemy}</b></div></div>
          </aside>
          <div className="duel-board">
            <div className="rival-banner">
              <div className="rival-avatar" aria-hidden="true">{RIVAL_PORTRAITS[stage]}</div>
              <div><span>OPONENTE · IA</span><b>{CAMPAIGN[stage].enemy}</b><small>{CAMPAIGN[stage].name}</small></div>
            </div>
            <div className="life-row enemy-life">
              <div className="grave-pile"><b>CEMENTERIO</b><span>{enemyGraveyard.length} cartas</span>
                <small>{enemyGraveyard.slice(-2).map(card => card.name).join(' · ') || 'Vacío'}</small></div>
              <span>LP</span><b>{enemyLp.toLocaleString()}</b>
              <div className="life-bar"><i style={{ width: `${enemyLp / 80}%` }}></i></div></div>
            <div className="field monster-field enemy-field" aria-label="Cinco zonas de monstruos del rival">
              {Array.from({ length: 5 }, (_, index) => {
                const card = enemyField[index]
                return <div className={`board-slot ${card?.position === 'defense' ? 'defense-slot' : ''} ${card ? 'filled' : ''}`} key={index}>
                  {card && <CardView card={card} compact faceDown={card.faceDown} />}
                </div>
              })}
            </div>
            <div className="field backrow-field enemy-backrow" aria-label="Cinco zonas de mágicas y trampas del rival">
              {Array.from({ length: 5 }, (_, index) => {
                const card = enemyBackrow[index]
                return <div className={`board-slot ${card ? 'filled' : ''}`} key={index}>
                  {card && <CardView card={card} compact faceDown />}
                </div>
              })}
            </div>
            <div className={`phase-bar ${turn}`}><span>{turn === 'player' ? 'TU TURNO' : 'TURNO ENEMIGO'}</span><b>{phase}</b></div>
            <div className="field monster-field player-field" aria-label="Cinco zonas de monstruos del jugador">
              {Array.from({ length: 5 }, (_, index) => {
                const card = playerField[index]
                const hasAttacked = card ? attackedCardIds.includes(card.boardId) : false
                return <div className={`board-slot ${card?.position === 'defense' ? 'defense-slot' : ''} ${card ? 'filled' : ''} ${hasAttacked ? 'has-attacked' : ''}`} key={index}>
                  {card && <CardView card={card} compact faceDown={card.faceDown} disabled={card.position !== 'attack' || turn !== 'player' || phase !== 'Batalla' || hasAttacked} onClick={() => playerAttack(card)} />}
                </div>
              })}
            </div>
            <div className="field backrow-field player-backrow" aria-label="Cinco zonas de mágicas y trampas del jugador">
              {Array.from({ length: 5 }, (_, index) => {
                const card = playerBackrow[index]
                return <div className={`board-slot ${card ? 'filled' : ''}`} key={index}>
                  {card && <CardView card={card} compact faceDown onClick={() => activateBackrow(card, 'player')} />}
                </div>
              })}
            </div>
            <div className="life-row player-life">
              <div className="grave-pile"><b>CEMENTERIO</b><span>{playerGraveyard.length} cartas</span>
                <small>{playerGraveyard.slice(-2).map(card => card.name).join(' · ') || 'Vacío'}</small></div>
              <span>LP</span><b>{playerLp.toLocaleString()}</b>
              <div className="life-bar"><i style={{ width: `${playerLp / 80}%` }}></i></div></div>
          </div>
          <aside className="hand-panel">
            <div className="phase-actions">
              {phase === 'Preparación'
                ? <button type="button" disabled={turn !== 'player'} onClick={() => setPhase('Batalla')}>FASE BATALLA</button>
                : <button type="button" onClick={endTurn}>TERMINAR TURNO</button>}
            </div>
            <p>MANO · {playerHand.length}</p>
            <div className="hand">{playerHand.map(card => <CardView key={card.boardId} card={card}
              disabled={turn !== 'player' || phase !== 'Preparación'}
              onClick={() => isMonsterType(card.cardType) ? summon(card) : setBackrow(card)} />)}</div>
            <p className="duel-rule-hint">Monstruos: {playerField.length}/5 · Mágicas/Trampas: {playerBackrow.length}/5</p>
            <div className="battle-log"><span>REGISTRO</span><p>{log}</p></div>
          </aside>
          {pendingSummon && (
            <div className="summon-overlay" role="presentation">
              <section className="summon-dialog" role="dialog" aria-modal="true" aria-labelledby="summon-title">
                <p className="eyebrow">INVOCACIÓN</p>
                <h2 id="summon-title">{pendingSummon.name}</h2>
                <p>Elige la posición antes de invocar. Solo puedes invocar un monstruo por turno.</p>
                <div>
                  <button type="button" onClick={() => completeSummon('attack')}>ATAQUE · BOCA ARRIBA</button>
                  <button type="button" onClick={() => completeSummon('defense')}>DEFENSA · BOCA ABAJO</button>
                </div>
                <button className="summon-cancel" type="button" onClick={() => setPendingSummon(null)}>CANCELAR</button>
              </section>
            </div>
          )}
          {winner && (
            <div className="result-overlay"><div className="result-card">
              <span>{winner === 'player' ? 'VICTORIA' : 'DERROTA'}</span>
              <h2>{winner === 'player' ? 'Sello conquistado' : 'La oscuridad prevalece'}</h2>
              {winner === 'player' && <p>Recompensa: ◈ {CAMPAIGN[stage].reward}</p>}
              <button className="primary-button" onClick={() => winner === 'player' ? setScreen('campaign') : startDuel(stage)} type="button">
                {winner === 'player' ? 'CONTINUAR' : 'REINTENTAR'}
              </button>
            </div></div>
          )}
        </section>
      )}
    </main>
  )
}
