import { formatName } from '../utils/battleUtils';

export default function HealthBar({ pokemon, currentHp, isPlayer }) {
  const maxHp = pokemon.stats.hp;
  const hpPercent = Math.max(0, (currentHp / maxHp) * 100);

  let barColor = 'bg-green-500';
  if (hpPercent <= 20) barColor = 'bg-red-500';
  else if (hpPercent <= 50) barColor = 'bg-yellow-400';

  return (
    <div
      className={`border-[3px] border-black bg-white p-2 rounded-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,0.3)] ${
        isPlayer ? 'ml-auto' : 'mr-auto'
      }`}
      style={{ width: '220px' }}
    >
      <div className="flex justify-between items-center mb-1">
        <span className="text-[9px] text-black font-bold">
          {formatName(pokemon.name)}
        </span>
        <span className="text-[7px] text-gray-500">
          Lv50
        </span>
      </div>

      <div className="flex items-center gap-1">
        <span className="text-[7px] text-black font-bold">HP</span>
        <div className="flex-1 h-2.5 bg-gray-800 border border-black rounded-sm overflow-hidden">
          <div
            className={`h-full ${barColor} transition-all duration-500 ease-out`}
            style={{ width: `${hpPercent}%` }}
          />
        </div>
      </div>

      {isPlayer && (
        <div className="text-right mt-0.5">
          <span className="text-[8px] text-black">
            {Math.max(0, currentHp)}/{maxHp}
          </span>
        </div>
      )}
    </div>
  );
}
