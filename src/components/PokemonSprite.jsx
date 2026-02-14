import { formatName } from '../utils/battleUtils';

export default function PokemonSprite({ pokemon, isPlayer, isFainted, isHit }) {
  const sprite = isPlayer ? pokemon.sprites.back : pokemon.sprites.front;

  const animClass = isFainted
    ? 'animate-faint'
    : isHit
      ? 'animate-shake'
      : isPlayer
        ? 'animate-slide-left'
        : 'animate-slide-right';

  return (
    <div className={`flex flex-col items-center ${animClass}`}>
      <img
        src={sprite}
        alt={pokemon.name}
        className="w-28 h-28 sm:w-36 sm:h-36"
        style={{ imageRendering: 'pixelated' }}
        draggable={false}
      />
      {isPlayer && (
        <span className="text-[8px] mt-1 text-black tracking-wider">
          {formatName(pokemon.name)}
        </span>
      )}
    </div>
  );
}
