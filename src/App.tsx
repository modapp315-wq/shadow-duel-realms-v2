import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Card = {
  id: number
  name: string
  cardType: 'normal' | 'effect' | 'fusion' | 'ritual' | 'spell' | 'trap'
  element: 'Viento' | 'Fuego' | 'Agua' | 'Tierra' | 'Luz' | 'Sombra'
  atk: number
  def: number
  glyph: string
  effect: string
}

type DuelCard = Card & { boardId: number }

const CARD_POOL: Card[] = [
  { id: 1, name: 'Leon del Alba', cardType: 'effect', element: 'Luz', atk: 1800, def: 1400, glyph: '☀', effect: '+300 ATQ contra Sombra' },
  { id: 2, name: 'Dragon Carbon', cardType: 'normal', element: 'Fuego', atk: 2100, def: 1100, glyph: '◆', effect: 'Un antiguo guardian de las llamas.' },
  { id: 3, name: 'Serpiente Niebla', cardType: 'normal', element: 'Agua', atk: 1500, def: 1600, glyph: '◈', effect: 'Se desliza entre la bruma del valle.' },
  { id: 4, name: 'Golem del Valle', cardType: 'normal', element: 'Tierra', atk: 1700, def: 2200, glyph: '▲', effect: 'Protector de las ruinas olvidadas.' },
  { id: 5, name: 'Cuervo Eclipse', cardType: 'normal', element: 'Sombra', atk: 1900, def: 1200, glyph: '◉', effect: 'Su vuelo anuncia la noche.' },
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

function makeDeck(prefix: number): DuelCard[] {
  const cards = [...CARD_POOL].sort(() => Math.random() - 0.5).slice(0, 7)
  return cards.map((card, index) => ({ ...card, boardId: prefix * 100 + index }))
}

function CardView({ card, onClick, compact = false }: { card: DuelCard | Card; onClick?: () => void; compact?: boolean }) {
  const isMonster = !['spell', 'trap'].includes(card.cardType)
  const stars = Math.max(1, Math.ceil(card.atk / 700))
  const elementSymbols = { Viento: '〰', Fuego: '♨', Agua: '◌', Tierra: '◆', Luz: '☼', Sombra: '◉' }
  const typeLabels = {
    normal: 'Monstruo normal',
    effect: 'Monstruo de efecto',
    fusion: 'Monstruo de fusión',
    ritual: 'Monstruo ritual',
    spell: 'Mágica',
    trap: 'Trampa',
  }

  return (
    <button className={`card card-${card.cardType} ${compact ? 'compact' : ''} element-${card.element.toLowerCase()}`} onClick={onClick} type="button">
      <span className="card-heading">
        <span className="card-name">{card.name}</span>
        <span className="card-element" title={card.element}>{elementSymbols[card.element]}</span>
      </span>
      {isMonster && <span className="card-stars" aria-label={`${stars} estrellas`}>{Array.from({ length: stars }, (_, index) => <i key={index}>★</i>)}</span>}
      <span className="card-art"><b>{card.glyph}</b></span>
      <span className="card-code">SHADOW REALMS · {typeLabels[card.cardType].toUpperCase()}</span>
      <span className="card-description">
        <b>{card.cardType === 'normal' ? '[GUARDIAN]' : `[${typeLabels[card.cardType].toUpperCase()}]`}</b>
        <span>{card.effect}</span>
        {isMonster && <em>ATQ/{card.atk} · DEF/{card.def}</em>}
      </span>
    </button>
  )
}

export default App

function App() {
  const [screen, setScreen] = useState<'menu' | 'campaign' | 'duel'>('menu')
  const [stage, setStage] = useState(0)
  const [playerLp, setPlayerLp] = useState(8000)
  const [enemyLp, setEnemyLp] = useState(8000)
  const [turn, setTurn] = useState<'player' | 'enemy'>('player')
  const [phase, setPhase] = useState<'Preparación' | 'Batalla'>('Preparación')
  const [playerHand, setPlayerHand] = useState<DuelCard[]>([])
  const [, setEnemyHand] = useState<DuelCard[]>([])
  const [playerField, setPlayerField] = useState<DuelCard[]>([])
  const [enemyField, setEnemyField] = useState<DuelCard[]>([])
  const [, setPlayerDeck] = useState<DuelCard[]>([])
  const [log, setLog] = useState('La partida ha comenzado.')
  const [progress, setProgress] = useState(() => Number(localStorage.getItem('shadow-progress') || 0))
  const [coins, setCoins] = useState(() => Number(localStorage.getItem('shadow-coins') || 300))

  const winner = useMemo(() => {
    if (playerLp <= 0) return 'enemy'
    if (enemyLp <= 0) return 'player'
    return null
  }, [playerLp, enemyLp])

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

  function startDuel(index = stage) {
    setStage(index)
    setPlayerLp(8000)
    setEnemyLp(8000)
    setTurn('player')
    setPhase('Preparación')
    const deck = makeDeck(1)
    setPlayerDeck(deck.slice(5))
    setPlayerHand(deck.slice(0, 5))
    setEnemyHand(makeDeck(2).slice(0, 5))
    setPlayerField([])
    setEnemyField([])
    setLog('Turno de preparación. Invoca a tus guardianes.')
    setScreen('duel')
  }

  function summon(card: DuelCard) {
    if (turn !== 'player' || playerField.length >= 3 || !['normal', 'effect', 'fusion', 'ritual'].includes(card.cardType)) return
    setPlayerField(current => [...current, card])
    setPlayerHand(current => current.filter(item => item.boardId !== card.boardId))
    setLog(`${card.name} fue invocado en posición de ataque.`)
  }

  function useSpell(card: DuelCard) {
    if (turn !== 'player') return
    setPlayerHand(current => current.filter(item => item.boardId !== card.boardId))
    if (card.name === 'Cupula Solar') {
      setPlayerLp(value => Math.min(8000, value + 500))
      setLog('Cupula Solar restauró 500 LP.')
    } else {
      setEnemyLp(value => Math.max(0, value - 400))
      setLog('Tormenta del Norte infligió 400 puntos.')
    }
  }

  function playerAttack(attacker: DuelCard) {
    if (turn !== 'player' || phase !== 'Batalla') return
    if (enemyField.length === 0) {
      const damage = attacker.atk + (attacker.element === 'Luz' ? 100 : 0)
      setEnemyLp(value => Math.max(0, value - damage))
      setLog(`${attacker.name} infligió ${damage} puntos directos.`)
      return
    }
    const defender = [...enemyField].sort((a, b) => b.def - a.def)[0]
    const attack = attacker.element === 'Luz' && defender.element === 'Sombra' ? attacker.atk + 300 : attacker.atk
    if (attack > defender.def) {
      setEnemyField(current => current.filter(card => card.boardId !== defender.boardId))
      setEnemyLp(value => Math.max(0, value - (attack - defender.def)))
      setLog(`${attacker.name} destruyó a ${defender.name}.`)
    } else if (attack < defender.def) {
      setPlayerLp(value => Math.max(0, value - (defender.def - attack)))
      setLog(`${defender.name} resistió el ataque.`)
    } else {
      setPlayerField(current => current.filter(card => card.boardId !== attacker.boardId))
      setEnemyField(current => current.filter(card => card.boardId !== defender.boardId))
      setLog('Ambos guardianes fueron destruidos.')
    }
  }

  function endTurn() {
    if (turn !== 'player' || winner) return
    setTurn('enemy')
    setPhase('Preparación')
  }

  useEffect(() => {
    if (turn !== 'enemy' || winner) return
    const timer = window.setTimeout(() => {
      let summoned: DuelCard | undefined
      setEnemyHand(current => {
        summoned = current.find(card => ['normal', 'effect', 'fusion', 'ritual'].includes(card.cardType))
        if (summoned) setEnemyField(field => field.length < 3 ? [...field, summoned!] : field)
        return summoned ? current.filter(card => card.boardId !== summoned!.boardId) : current
      })
      window.setTimeout(() => {
        setPhase('Batalla')
        const attacker = summoned || enemyField.find(card => ['normal', 'effect', 'fusion', 'ritual'].includes(card.cardType))
        if (attacker) {
          if (playerField.length === 0) {
            setPlayerLp(value => Math.max(0, value - attacker.atk))
            setLog(`${CAMPAIGN[stage].enemy} atacó directamente por ${attacker.atk}.`)
          } else {
            const defender = [...playerField].sort((a, b) => b.def - a.def)[0]
            if (attacker.atk > defender.def) {
              setPlayerField(current => current.filter(card => card.boardId !== defender.boardId))
              setPlayerLp(value => Math.max(0, value - (attacker.atk - defender.def)))
              setLog(`${attacker.name} destruyó a ${defender.name}.`)
            } else if (attacker.atk < defender.def) {
              setEnemyLp(value => Math.max(0, value - (defender.def - attacker.atk)))
              setLog(`${defender.name} resistió el ataque.`)
            }
          }
        } else {
          setLog(`${CAMPAIGN[stage].enemy} pasó sin atacar.`)
        }
        setTurn('player')
        setPhase('Preparación')
        setPlayerDeck(current => {
          if (current.length === 0) return current
          const [next, ...rest] = current
          setPlayerHand(hand => [...hand, next])
          return rest
        })
      }, 900)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [turn, winner])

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

      {screen === 'duel' && (
        <section className="duel-screen">
          <aside className="duel-sidebar">
            <button onClick={() => setScreen('campaign')} type="button">← CAMPAÑA</button>
            <p>DESAFÍO</p><h3>{CAMPAIGN[stage].name}</h3>
            <div className="duelist"><div className="avatar">{CAMPAIGN[stage].enemy[0]}</div>
              <div><span>RIVAL</span><b>{CAMPAIGN[stage].enemy}</b></div></div>
          </aside>
          <div className="duel-board">
            <div className="life-row enemy-life"><span>LP</span><b>{enemyLp.toLocaleString()}</b>
              <div className="life-bar"><i style={{ width: `${enemyLp / 80}%` }}></i></div></div>
            <div className="field enemy-field">
              {enemyField.map(card => <div className="board-slot filled" key={card.boardId}><CardView card={card} compact /></div>)}
              {Array.from({ length: Math.max(0, 3 - enemyField.length) }).map((_, index) => <div className="board-slot" key={index}></div>)}
            </div>
            <div className={`phase-bar ${turn}`}><span>{turn === 'player' ? 'TU TURNO' : 'TURNO ENEMIGO'}</span><b>{phase}</b></div>
            <div className="field player-field">
              {playerField.map(card => <div className="board-slot filled" key={card.boardId}>
                <CardView card={card} compact onClick={() => playerAttack(card)} /></div>)}
              {Array.from({ length: Math.max(0, 3 - playerField.length) }).map((_, index) => <div className="board-slot" key={index}></div>)}
            </div>
            <div className="life-row player-life"><span>LP</span><b>{playerLp.toLocaleString()}</b>
              <div className="life-bar"><i style={{ width: `${playerLp / 80}%` }}></i></div></div>
          </div>
          <aside className="hand-panel">
            <div className="phase-actions">
              {phase === 'Preparación'
                ? <button type="button" onClick={() => setPhase('Batalla')}>FASE BATALLA</button>
                : <button type="button" onClick={endTurn}>TERMINAR TURNO</button>}
            </div>
            <p>MANO · {playerHand.length}</p>
            <div className="hand">{playerHand.map(card => <CardView key={card.boardId} card={card}
              onClick={() => ['spell', 'trap'].includes(card.cardType) ? useSpell(card) : summon(card)} />)}</div>
            <div className="battle-log"><span>REGISTRO</span><p>{log}</p></div>
          </aside>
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
