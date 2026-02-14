const BASE_URL = 'https://pokeapi.co/api/v2';

function getRandomId() {
  return Math.floor(Math.random() * 151) + 1;
}

function pickRandom(arr, count) {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

async function fetchMoveDetails(moveUrl) {
  try {
    const res = await fetch(moveUrl);
    const data = await res.json();
    return {
      name: data.name,
      power: data.power || 40,
      type: data.type.name,
      accuracy: data.accuracy || 100,
      pp: data.pp || 20,
      damage_class: data.damage_class?.name || 'physical',
    };
  } catch {
    return {
      name: 'tackle',
      power: 40,
      type: 'normal',
      accuracy: 100,
      pp: 35,
      damage_class: 'physical',
    };
  }
}

export async function fetchPokemon() {
  const id = getRandomId();
  const res = await fetch(`${BASE_URL}/pokemon/${id}`);
  const data = await res.json();

  const movesWithPower = data.moves
    .filter((m) => m.version_group_details.some(
      (d) => d.move_learn_method.name === 'level-up'
    ))
    .slice(0, 20);

  const selectedMoves = pickRandom(
    movesWithPower.length >= 4 ? movesWithPower : data.moves.slice(0, 20),
    4
  );

  const moves = await Promise.all(
    selectedMoves.map((m) => fetchMoveDetails(m.move.url))
  );

  return {
    id: data.id,
    name: data.name,
    sprites: {
      front: data.sprites.front_default,
      back: data.sprites.back_default,
    },
    stats: {
      hp: data.stats[0].base_stat,
      attack: data.stats[1].base_stat,
      defense: data.stats[2].base_stat,
      spAttack: data.stats[3].base_stat,
      spDefense: data.stats[4].base_stat,
      speed: data.stats[5].base_stat,
    },
    types: data.types.map((t) => t.type.name),
    moves,
  };
}

export async function fetchTeamAndEnemy() {
  const [p1, p2, p3, enemy] = await Promise.all([
    fetchPokemon(),
    fetchPokemon(),
    fetchPokemon(),
    fetchPokemon(),
  ]);
  return { team: [p1, p2, p3], enemy };
}
