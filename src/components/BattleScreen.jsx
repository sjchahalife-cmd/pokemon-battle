import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchTeamAndEnemy } from '../api/pokeapi';
import {
  calculateDamage,
  getEffectivenessText,
  determineFirstAttacker,
  formatName,
  formatMoveName,
  canEscape,
} from '../utils/battleUtils';
import PokemonSprite from './PokemonSprite';
import HealthBar from './HealthBar';
import BattleLog from './BattleLog';
import Menu from './Menu';

const PHASE = {
  LOADING: 'loading',
  INTRO: 'intro',
  PLAYER_TURN: 'player_turn',
  ANIMATING: 'animating',
  FORCE_SWITCH: 'force_switch',
  GAME_OVER: 'game_over',
  ESCAPED: 'escaped',
};

const INITIAL_BAG = [
  { id: 'potion', name: 'POTION', desc: 'Restores 20 HP', healAmount: 20, count: 3 },
  { id: 'super-potion', name: 'SUPER POTION', desc: 'Restores 50 HP', healAmount: 50, count: 1 },
  { id: 'full-restore', name: 'FULL RESTORE', desc: 'Restores all HP', healAmount: 9999, count: 1 },
];

export default function BattleScreen() {
  const [team, setTeam] = useState([]);
  const [teamHp, setTeamHp] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [enemyPokemon, setEnemyPokemon] = useState(null);
  const [enemyHp, setEnemyHp] = useState(0);
  const [phase, setPhase] = useState(PHASE.LOADING);
  const [messages, setMessages] = useState(['Loading battle...']);
  const [subMenu, setSubMenu] = useState(null);
  const [playerHit, setPlayerHit] = useState(false);
  const [enemyHit, setEnemyHit] = useState(false);
  const [playerFainted, setPlayerFainted] = useState(false);
  const [enemyFainted, setEnemyFainted] = useState(false);
  const [bag, setBag] = useState(INITIAL_BAG);
  const [escapeAttempts, setEscapeAttempts] = useState(0);

  const isAnimating = useRef(false);

  const playerPokemon = team[activeIndex] || null;
  const playerHp = teamHp[activeIndex] || 0;

  const setPlayerHp = useCallback((val) => {
    setTeamHp((prev) => {
      const next = [...prev];
      next[activeIndex] = typeof val === 'function' ? val(prev[activeIndex]) : val;
      return next;
    });
  }, [activeIndex]);

  const initBattle = useCallback(async () => {
    setPhase(PHASE.LOADING);
    setMessages(['Loading battle...']);
    setSubMenu(null);
    setPlayerFainted(false);
    setEnemyFainted(false);
    setPlayerHit(false);
    setEnemyHit(false);
    setEscapeAttempts(0);
    setBag(INITIAL_BAG.map((item) => ({ ...item })));
    isAnimating.current = false;

    try {
      const { team: newTeam, enemy } = await fetchTeamAndEnemy();
      setTeam(newTeam);
      setTeamHp(newTeam.map((p) => p.stats.hp));
      setActiveIndex(0);
      setEnemyPokemon(enemy);
      setEnemyHp(enemy.stats.hp);
      setMessages([
        `A wild ${formatName(enemy.name)} appeared!`,
        `Go! ${formatName(newTeam[0].name)}!`,
      ]);
      setPhase(PHASE.INTRO);
    } catch (err) {
      setMessages(['Failed to load Pokemon. Retrying...']);
      setTimeout(initBattle, 2000);
    }
  }, []);

  useEffect(() => {
    initBattle();
  }, [initBattle]);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const triggerHit = async (target) => {
    if (target === 'enemy') {
      setEnemyHit(true);
      await sleep(350);
      setEnemyHit(false);
    } else {
      setPlayerHit(true);
      await sleep(350);
      setPlayerHit(false);
    }
  };

  const executeAttack = useCallback(
    async (attacker, defender, move, defenderHp) => {
      const msgs = [];
      msgs.push(`${formatName(attacker.name)} used ${formatMoveName(move.name)}!`);

      const hitRoll = Math.random() * 100;
      if (hitRoll > move.accuracy) {
        msgs.push(`${formatName(attacker.name)}'s attack missed!`);
        return { msgs, newHp: defenderHp, fainted: false };
      }

      const { damage, effectiveness } = calculateDamage(attacker, defender, move);
      const newHp = Math.max(0, defenderHp - damage);

      const effText = getEffectivenessText(effectiveness);
      if (effText) msgs.push(effText);

      return { msgs, newHp, fainted: newHp <= 0, damage };
    },
    []
  );

  const doEnemyAttack = useCallback(
    async (currentPlayerHp) => {
      const enemyMove = enemyPokemon.moves[Math.floor(Math.random() * enemyPokemon.moves.length)];
      const result = await executeAttack(enemyPokemon, playerPokemon, enemyMove, currentPlayerHp);

      setMessages(result.msgs);
      await sleep(600);
      if (result.damage) await triggerHit('player');
      setPlayerHp(result.newHp);
      await sleep(1200);

      if (result.fainted) {
        setPlayerFainted(true);
        const aliveCount = teamHp.filter((hp, i) => i !== activeIndex && hp > 0).length;
        if (aliveCount === 0) {
          setMessages([
            `${formatName(playerPokemon.name)} fainted!`,
            `You have no more Pokemon! You blacked out!`,
          ]);
          setPhase(PHASE.GAME_OVER);
        } else {
          setMessages([
            `${formatName(playerPokemon.name)} fainted!`,
            `Choose the next Pokemon!`,
          ]);
          setPhase(PHASE.FORCE_SWITCH);
        }
        return true;
      }
      return false;
    },
    [enemyPokemon, playerPokemon, teamHp, activeIndex, executeAttack, setPlayerHp]
  );

  const handleSelectMove = useCallback(
    async (moveIndex) => {
      if (phase !== PHASE.PLAYER_TURN || isAnimating.current) return;
      isAnimating.current = true;
      setPhase(PHASE.ANIMATING);
      setSubMenu(null);

      const playerMove = playerPokemon.moves[moveIndex];
      const enemyMove = enemyPokemon.moves[Math.floor(Math.random() * enemyPokemon.moves.length)];
      const first = determineFirstAttacker(playerPokemon, enemyPokemon);

      if (first === 'player') {
        // Player attacks first
        const r1 = await executeAttack(playerPokemon, enemyPokemon, playerMove, enemyHp);
        setMessages(r1.msgs);
        await sleep(600);
        if (r1.damage) await triggerHit('enemy');
        setEnemyHp(r1.newHp);
        await sleep(1200);

        if (r1.fainted) {
          setEnemyFainted(true);
          setMessages([`${formatName(enemyPokemon.name)} fainted!`, `${formatName(playerPokemon.name)} wins!`]);
          setPhase(PHASE.GAME_OVER);
          isAnimating.current = false;
          return;
        }

        // Enemy attacks second
        const fainted = await doEnemyAttack(playerHp);
        if (fainted) { isAnimating.current = false; return; }
      } else {
        // Enemy attacks first
        const r1 = await executeAttack(enemyPokemon, playerPokemon, enemyMove, playerHp);
        setMessages(r1.msgs);
        await sleep(600);
        if (r1.damage) await triggerHit('player');
        setPlayerHp(r1.newHp);
        await sleep(1200);

        if (r1.fainted) {
          setPlayerFainted(true);
          const aliveCount = teamHp.filter((hp, i) => i !== activeIndex && hp > 0).length;
          if (aliveCount === 0) {
            setMessages([`${formatName(playerPokemon.name)} fainted!`, `You blacked out!`]);
            setPhase(PHASE.GAME_OVER);
          } else {
            setMessages([`${formatName(playerPokemon.name)} fainted!`, `Choose the next Pokemon!`]);
            setPhase(PHASE.FORCE_SWITCH);
          }
          isAnimating.current = false;
          return;
        }

        // Player attacks second
        const r2 = await executeAttack(playerPokemon, enemyPokemon, playerMove, enemyHp);
        setMessages(r2.msgs);
        await sleep(600);
        if (r2.damage) await triggerHit('enemy');
        setEnemyHp(r2.newHp);
        await sleep(1200);

        if (r2.fainted) {
          setEnemyFainted(true);
          setMessages([`${formatName(enemyPokemon.name)} fainted!`, `${formatName(playerPokemon.name)} wins!`]);
          setPhase(PHASE.GAME_OVER);
          isAnimating.current = false;
          return;
        }
      }

      setMessages([`What will ${formatName(playerPokemon.name)} do?`]);
      setPhase(PHASE.PLAYER_TURN);
      isAnimating.current = false;
    },
    [phase, playerPokemon, enemyPokemon, playerHp, enemyHp, teamHp, activeIndex, executeAttack, doEnemyAttack, setPlayerHp]
  );

  const handleSwitch = useCallback(
    async (newIndex) => {
      if (isAnimating.current) return;

      const isForced = phase === PHASE.FORCE_SWITCH;

      isAnimating.current = true;
      setPhase(PHASE.ANIMATING);
      setSubMenu(null);
      setPlayerFainted(false);

      const oldName = playerPokemon ? formatName(playerPokemon.name) : '';
      const newName = formatName(team[newIndex].name);

      if (!isForced && playerPokemon) {
        setMessages([`${oldName}, come back!`, `Go! ${newName}!`]);
      } else {
        setMessages([`Go! ${newName}!`]);
      }

      await sleep(1000);
      setActiveIndex(newIndex);
      await sleep(500);

      if (!isForced) {
        // Enemy gets a free attack when voluntarily switching
        const fainted = await doEnemyAttack(teamHp[newIndex]);
        if (fainted) { isAnimating.current = false; return; }
      }

      setMessages([`What will ${newName} do?`]);
      setPhase(PHASE.PLAYER_TURN);
      isAnimating.current = false;
    },
    [phase, playerPokemon, team, teamHp, doEnemyAttack]
  );

  const handleUseItem = useCallback(
    async (itemId) => {
      if (phase !== PHASE.PLAYER_TURN || isAnimating.current) return;
      isAnimating.current = true;
      setPhase(PHASE.ANIMATING);
      setSubMenu(null);

      const item = bag.find((b) => b.id === itemId);
      if (!item || item.count <= 0) {
        isAnimating.current = false;
        setPhase(PHASE.PLAYER_TURN);
        return;
      }

      // Use the item
      setBag((prev) => prev.map((b) =>
        b.id === itemId ? { ...b, count: b.count - 1 } : b
      ));

      const maxHp = playerPokemon.stats.hp;
      const healed = Math.min(item.healAmount, maxHp - playerHp);
      setPlayerHp(Math.min(maxHp, playerHp + item.healAmount));

      setMessages([
        `You used ${item.name}!`,
        healed > 0 ? `${formatName(playerPokemon.name)} recovered ${healed} HP!` : `It had no effect...`,
      ]);
      await sleep(2000);

      // Enemy gets a free attack after using an item
      const fainted = await doEnemyAttack(Math.min(maxHp, playerHp + item.healAmount));
      if (fainted) { isAnimating.current = false; return; }

      setMessages([`What will ${formatName(playerPokemon.name)} do?`]);
      setPhase(PHASE.PLAYER_TURN);
      isAnimating.current = false;
    },
    [phase, bag, playerPokemon, playerHp, doEnemyAttack, setPlayerHp]
  );

  const handleRun = useCallback(
    async () => {
      if (phase !== PHASE.PLAYER_TURN || isAnimating.current) return;
      isAnimating.current = true;
      setPhase(PHASE.ANIMATING);
      setSubMenu(null);

      const newAttempts = escapeAttempts + 1;
      setEscapeAttempts(newAttempts);

      const escaped = canEscape(playerPokemon.stats.speed, enemyPokemon.stats.speed, newAttempts);

      if (escaped) {
        setMessages(['Got away safely!']);
        await sleep(1500);
        setPhase(PHASE.ESCAPED);
        isAnimating.current = false;
        return;
      }

      setMessages(["Can't escape!"]);
      await sleep(1200);

      // Enemy gets a free attack
      const fainted = await doEnemyAttack(playerHp);
      if (fainted) { isAnimating.current = false; return; }

      setMessages([`What will ${formatName(playerPokemon.name)} do?`]);
      setPhase(PHASE.PLAYER_TURN);
      isAnimating.current = false;
    },
    [phase, escapeAttempts, playerPokemon, enemyPokemon, playerHp, doEnemyAttack]
  );

  const handleIntroDone = useCallback(() => {
    if (phase === PHASE.INTRO) {
      setMessages([`What will ${formatName(playerPokemon.name)} do?`]);
      setPhase(PHASE.PLAYER_TURN);
    }
  }, [phase, playerPokemon]);

  // Loading screen
  if (phase === PHASE.LOADING || !playerPokemon || !enemyPokemon) {
    return (
      <div className="w-full max-w-lg mx-auto border-[5px] border-black rounded-md bg-[#c4cfa1] p-6 flex items-center justify-center min-h-[480px]">
        <div className="text-center">
          <div className="text-sm text-black animate-pulse mb-4">Loading...</div>
          <div className="flex gap-1 justify-center">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-3 h-3 bg-black rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const showMenu = phase === PHASE.PLAYER_TURN || phase === PHASE.FORCE_SWITCH;

  return (
    <div className="w-full max-w-lg mx-auto border-[5px] border-black rounded-md bg-[#c4cfa1] overflow-hidden shadow-2xl">
      {/* Battle Arena */}
      <div className="relative h-64 p-3">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="w-full h-full"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, #000 3px, #000 4px), repeating-linear-gradient(90deg, transparent, transparent 3px, #000 3px, #000 4px)',
              backgroundSize: '8px 8px',
            }}
          />
        </div>

        {/* Enemy Pokemon (top-right) */}
        <div className="absolute top-2 left-2 z-10" style={{ width: '220px' }}>
          <HealthBar pokemon={enemyPokemon} currentHp={enemyHp} isPlayer={false} />
        </div>
        <div className="absolute top-8 right-4 z-10">
          <PokemonSprite
            pokemon={enemyPokemon}
            isPlayer={false}
            isFainted={enemyFainted}
            isHit={enemyHit}
          />
        </div>

        {/* Ground line enemy */}
        <div className="absolute top-[155px] right-0 w-48 h-4 bg-[#a0b070] rounded-l-full border-t-2 border-black/20" />

        {/* Player Pokemon (bottom-left) */}
        <div className="absolute bottom-2 right-2 z-10" style={{ width: '220px' }}>
          <HealthBar pokemon={playerPokemon} currentHp={playerHp} isPlayer={true} />
        </div>
        <div className="absolute bottom-2 left-4 z-10">
          <PokemonSprite
            pokemon={playerPokemon}
            isPlayer={true}
            isFainted={playerFainted}
            isHit={playerHit}
          />
        </div>

        {/* Ground line player */}
        <div className="absolute bottom-[2px] left-0 w-52 h-4 bg-[#a0b070] rounded-r-full border-t-2 border-black/20" />
      </div>

      {/* Bottom Panel */}
      <div className="bg-[#f8f8e8] border-t-[4px] border-black p-2 space-y-2">
        {phase === PHASE.GAME_OVER || phase === PHASE.ESCAPED ? (
          <div>
            <BattleLog messages={messages} onMessageDone={() => {}} />
            <button
              onClick={initBattle}
              className="mt-2 w-full border-[3px] border-black bg-white px-4 py-2.5 text-[10px] text-black
                         hover:bg-gray-200 active:bg-gray-300 transition-colors rounded-sm
                         shadow-[3px_3px_0px_0px_rgba(0,0,0,0.3)]"
            >
              NEW BATTLE
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <div className="flex-1">
              <BattleLog
                messages={messages}
                onMessageDone={phase === PHASE.INTRO ? handleIntroDone : undefined}
              />
            </div>
            {showMenu && (
              <div className="w-[200px] flex-shrink-0">
                {phase === PHASE.FORCE_SWITCH ? (
                  <Menu
                    moves={[]}
                    subMenu="pokemon"
                    onOpenSubMenu={() => {}}
                    onCloseSubMenu={() => {}}
                    onSelectMove={() => {}}
                    onUseItem={() => {}}
                    onSwitch={handleSwitch}
                    onRun={() => {}}
                    bag={bag}
                    team={team}
                    teamHp={teamHp}
                    activeIndex={activeIndex}
                    disabled={false}
                  />
                ) : (
                  <Menu
                    moves={playerPokemon.moves}
                    onSelectMove={handleSelectMove}
                    onUseItem={handleUseItem}
                    onSwitch={handleSwitch}
                    onRun={handleRun}
                    subMenu={subMenu}
                    onOpenSubMenu={setSubMenu}
                    onCloseSubMenu={() => setSubMenu(null)}
                    bag={bag}
                    team={team}
                    teamHp={teamHp}
                    activeIndex={activeIndex}
                    disabled={phase !== PHASE.PLAYER_TURN}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
