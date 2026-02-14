import { formatMoveName, formatName } from '../utils/battleUtils';

const MOVE_TYPE_COLORS = {
  normal: '#A8A878', fire: '#F08030', water: '#6890F0', electric: '#F8D030',
  grass: '#78C850', ice: '#98D8D8', fighting: '#C03028', poison: '#A040A0',
  ground: '#E0C068', flying: '#A890F0', psychic: '#F85888', bug: '#A8B820',
  rock: '#B8A038', ghost: '#705898', dragon: '#7038F8', dark: '#705848',
  steel: '#B8B8D0', fairy: '#EE99AC',
};

const BTN = `border border-black/20 text-[8px] text-black text-left
             hover:bg-gray-200 active:bg-gray-300 transition-colors
             disabled:opacity-50 disabled:cursor-not-allowed`;

function BackButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full border-t-2 border-black/20 px-2 py-1.5 text-[8px] text-black
                 hover:bg-gray-200 transition-colors"
    >
      BACK
    </button>
  );
}

function MovesPanel({ moves, disabled, onSelectMove, onBack }) {
  return (
    <div className="border-[4px] border-black bg-white rounded-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,0.3)]">
      <div className="grid grid-cols-2 gap-0">
        {moves.map((move, i) => (
          <button
            key={i}
            onClick={() => !disabled && onSelectMove(i)}
            disabled={disabled}
            className={`${BTN} px-2 py-2.5 flex flex-col gap-0.5`}
          >
            <span className="font-bold">{formatMoveName(move.name)}</span>
            <span
              className="text-[6px] px-1 py-0.5 rounded-sm text-white inline-block"
              style={{ backgroundColor: MOVE_TYPE_COLORS[move.type] || '#888' }}
            >
              {move.type.toUpperCase()}
            </span>
          </button>
        ))}
      </div>
      <BackButton onClick={onBack} />
    </div>
  );
}

function BagPanel({ bag, disabled, onUseItem, onBack }) {
  return (
    <div className="border-[4px] border-black bg-white rounded-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,0.3)]">
      <div className="flex flex-col">
        {bag.map((item) => (
          <button
            key={item.id}
            onClick={() => !disabled && item.count > 0 && onUseItem(item.id)}
            disabled={disabled || item.count <= 0}
            className={`${BTN} px-2 py-2 flex justify-between items-center`}
          >
            <span className="font-bold">{item.name}</span>
            <span className="text-[7px] text-gray-600">x{item.count}</span>
          </button>
        ))}
        {bag.length === 0 && (
          <div className="px-2 py-2 text-[8px] text-gray-500">No items.</div>
        )}
      </div>
      <BackButton onClick={onBack} />
    </div>
  );
}

function PokemonPanel({ team, teamHp, activeIndex, disabled, onSwitch, onBack }) {
  return (
    <div className="border-[4px] border-black bg-white rounded-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,0.3)]">
      <div className="flex flex-col">
        {team.map((poke, i) => {
          const hp = teamHp[i];
          const isFainted = hp <= 0;
          const isActive = i === activeIndex;
          return (
            <button
              key={i}
              onClick={() => !disabled && !isFainted && !isActive && onSwitch(i)}
              disabled={disabled || isFainted || isActive}
              className={`${BTN} px-2 py-1.5 flex items-center gap-2
                         ${isActive ? 'bg-yellow-100' : ''}
                         ${isFainted ? 'opacity-40' : ''}`}
            >
              <img
                src={poke.sprites.front}
                alt={poke.name}
                className="w-8 h-8"
                style={{ imageRendering: 'pixelated' }}
              />
              <div className="flex-1 min-w-0">
                <div className="font-bold truncate">{formatName(poke.name)}</div>
                <div className="flex items-center gap-1 mt-0.5">
                  <div className="flex-1 h-1.5 bg-gray-300 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        hp / poke.stats.hp > 0.5 ? 'bg-green-500' :
                        hp / poke.stats.hp > 0.2 ? 'bg-yellow-400' : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.max(0, (hp / poke.stats.hp) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[6px] text-gray-500 w-12 text-right">
                    {Math.max(0, hp)}/{poke.stats.hp}
                  </span>
                </div>
              </div>
              {isActive && <span className="text-[6px] text-yellow-600">NOW</span>}
              {isFainted && <span className="text-[6px] text-red-500">FNT</span>}
            </button>
          );
        })}
      </div>
      <BackButton onClick={onBack} />
    </div>
  );
}

export default function Menu({
  moves, onSelectMove, onUseItem, onSwitch, onRun,
  subMenu, onOpenSubMenu, onCloseSubMenu,
  bag, team, teamHp, activeIndex,
  disabled,
}) {
  if (subMenu === 'fight') {
    return <MovesPanel moves={moves} disabled={disabled} onSelectMove={onSelectMove} onBack={() => onCloseSubMenu()} />;
  }
  if (subMenu === 'bag') {
    return <BagPanel bag={bag} disabled={disabled} onUseItem={onUseItem} onBack={() => onCloseSubMenu()} />;
  }
  if (subMenu === 'pokemon') {
    return (
      <PokemonPanel
        team={team} teamHp={teamHp} activeIndex={activeIndex}
        disabled={disabled} onSwitch={onSwitch} onBack={() => onCloseSubMenu()}
      />
    );
  }

  return (
    <div className="border-[4px] border-black bg-white rounded-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,0.3)]">
      <div className="grid grid-cols-2 gap-0">
        {[
          { label: 'FIGHT', key: 'fight' },
          { label: 'BAG', key: 'bag' },
          { label: 'POKéMON', key: 'pokemon' },
          { label: 'RUN', key: 'run' },
        ].map(({ label, key }) => (
          <button
            key={key}
            onClick={() => {
              if (disabled) return;
              if (key === 'run') { onRun(); return; }
              onOpenSubMenu(key);
            }}
            disabled={disabled}
            className={`border border-black/20 px-3 py-3 text-[9px] text-black
                       transition-colors font-bold
                       hover:bg-gray-200 active:bg-gray-300
                       disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
