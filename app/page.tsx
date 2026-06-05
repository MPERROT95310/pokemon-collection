"use client";

import { useEffect, useState } from "react";

type PokemonCard = {
  id: string;
  name: string;
  set: string;
  number: string;
  condition: string;
  price: number;
  marketPrice: number;
  frontImage: string;
  backImage: string;
};

type ApiCard = {
  id: string;
  name: string;
  number?: string;
  images?: {
    small?: string;
    large?: string;
  };
  set?: {
    id: string;
    name: string;
  };
  cardmarket?: {
    prices?: {
      averageSellPrice?: number;
      trendPrice?: number;
    };
  };
};

type PokemonApi = {
  name: string;
  url: string;
};

export default function Home() {
  const [cards, setCards] = useState<PokemonCard[]>([]);

  const [name, setName] = useState("");
  const [setNameValue, setSetNameValue] = useState("");
  const [condition, setCondition] = useState("");
  const [price, setPrice] = useState("");

  const [marketPrice, setMarketPrice] = useState(0);
  const [cardNumber, setCardNumber] = useState("");

  const [frontImage, setFrontImage] = useState("");
  const [backImage, setBackImage] = useState("");

  const [pokemonImage, setPokemonImage] = useState("");

  const [selectedPokemon, setSelectedPokemon] = useState<PokemonApi | null>(null);

  const [allSets, setAllSets] = useState<{ id: string; name: string }[]>([]);
  const [pokemonSuggestions, setPokemonSuggestions] = useState<PokemonApi[]>([]);
  const [showPokemonSuggestions, setShowPokemonSuggestions] = useState(false);

  const [availableCards, setAvailableCards] = useState<ApiCard[]>([]);
  const [setSuggestions, setSetSuggestions] = useState<string[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);

  const totalInvested = cards.reduce((s, c) => s + c.price, 0);
  const totalMarketValue = cards.reduce((s, c) => s + c.marketPrice, 0);
  const profit = totalMarketValue - totalInvested;

useEffect(() => {
  const saved = localStorage.getItem("cards");

  if (saved) {
    try {
      setCards(JSON.parse(saved));
    } catch (e) {
      console.error("Invalid localStorage data");
    }
  }
}, []);

  useEffect(() => {
    localStorage.setItem("cards", JSON.stringify(cards));
  }, [cards]);

useEffect(() => {
  fetch("https://api.pokemontcg.io/v2/sets")
    .then((r) => r.json())
    .then((d) =>
      setAllSets(d.data.map((s: any) => ({ id: s.id, name: s.name })))
    );
}, []);

  function resetForm() {
    setName("");
    setSetNameValue("");
    setCondition("");
    setPrice("");
    setCardNumber("");
    setMarketPrice(0);
    setFrontImage("");
    setBackImage("");
    setPokemonImage("");
    setSelectedPokemon(null);
    setAvailableCards([]);
    setShowPokemonSuggestions(false);
  }

  async function searchPokemon(value: string) {
    setName(value);

    if (value.length < 2) {
      setPokemonSuggestions([]);
      setShowPokemonSuggestions(false);
      return;
    }

    setShowPokemonSuggestions(true);

    const res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=100000");
    const data = await res.json();

    setPokemonSuggestions(
      data.results
        .filter((p: PokemonApi) =>
          p.name.toLowerCase().includes(value.toLowerCase())
        )
        .slice(0, 10)
    );
  }

  async function selectPokemon(pokemon: PokemonApi) {
    const res = await fetch(pokemon.url);
    const data = await res.json();

    setSelectedPokemon(pokemon);
    setName(data.name);
    setPokemonImage(data.sprites.front_default);

    setPokemonSuggestions([]);
    setShowPokemonSuggestions(false);
    setAvailableCards([]);
  }

async function searchCards() {
  if (!selectedPokemon) return;

  const setId = allSets.find(
    (s) => s.name === setNameValue
  )?.id;

  const setFilter = setId ? `set.id:${setId}` : "";

  const query = setFilter
    ? `${setFilter} name:${selectedPokemon.name}*`
    : `name:${selectedPokemon.name}*`;

  const res = await fetch(
    `https://api.pokemontcg.io/v2/cards?q=${encodeURIComponent(query)}&pageSize=250`
  );

  const data = await res.json();
  setAvailableCards(data.data || []);
}

  useEffect(() => {
    const t = setTimeout(() => {
      if (selectedPokemon) searchCards();
    }, 300);

    return () => clearTimeout(t);
  }, [setNameValue, selectedPokemon]);

function selectCard(card: ApiCard) {
  const cm = card.cardmarket?.prices;

  setName(card.name);
  setFrontImage(card.images?.small || "");
  setBackImage(card.images?.large || "");
  setCardNumber(card.number || "");

  if (card.set?.name) setSetNameValue(card.set.name);

setMarketPrice(cm ? (cm.averageSellPrice ?? cm.trendPrice ?? 0) : 0);

  setAvailableCards([]);
}

 function handleSetChange(value: string) {
  setSetNameValue(value);

  if (!value) return setSetSuggestions([]);

  setSetSuggestions(
    allSets
      .filter((s) =>
        s.name.toLowerCase().includes(value.toLowerCase())
      )
      .map((s) => s.name)
  );
}

  function addOrUpdateCard() {
    const newCard: PokemonCard = {
      id: editingId ?? crypto.randomUUID(),
      name,
      set: setNameValue,
      number: cardNumber,
      condition,
      price: Number(price),
      marketPrice,
      frontImage,
      backImage,
    };

    setCards((prev) =>
      editingId
        ? prev.map((c) => (c.id === editingId ? newCard : c))
        : [...prev, newCard]
    );

    resetForm();
  }
function deleteCard(id: string) {
  setCards((prev) => prev.filter((c) => c.id !== id));
}

function editCard(card: PokemonCard) {
  setEditingId(card.id);

  setName(card.name);
  setSetNameValue(card.set);
  setCardNumber(card.number);

  setCondition(card.condition);
  setPrice(String(card.price));
  setMarketPrice(card.marketPrice);

setFrontImage(card.frontImage);
setBackImage(card.backImage);
}
  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold">🎴 Collection Pokémon</h1>

      {/* SEARCH POKEMON */}
      <div className="relative mt-6">
        <input
          className="border p-2 w-full"
          value={name}
          placeholder="Nom Pokémon"
          onChange={(e) => searchPokemon(e.target.value)}
        />

        {showPokemonSuggestions && (
          <ul className="border bg-white absolute w-full z-10">
            {pokemonSuggestions.map((p) => (
              <li
                key={p.name}
                className="p-2 hover:bg-gray-200 cursor-pointer"
                onClick={() => selectPokemon(p)}
              >
                {p.name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* IMAGE */}
      {pokemonImage && (
        <img src={pokemonImage} className="w-24 mt-3" />
      )}

      {/* MARKET PRICE */}
      {marketPrice > 0 && (
        <div className="mt-4 p-3 border bg-green-50">
          Prix marché: {marketPrice.toFixed(2)} €
        </div>
      )}

      {/* SET */}
      <div className="relative mt-4">
        <input
          className="border p-2 w-full"
          value={setNameValue}
          placeholder="Set"
          onChange={(e) => handleSetChange(e.target.value)}
        />

        {setSuggestions.length > 0 && (
  <ul className="border bg-white absolute w-full z-10">
    {setSuggestions.map((s) => (
      <li
        key={s}
        className="p-2 hover:bg-gray-200 cursor-pointer"
        onClick={() => {
          setSetNameValue(s);
          setSetSuggestions([]);
        }}
      >
        {s}
      </li>
    ))}
  </ul>
)}
      </div>

      {/* CARDS */}
      {availableCards.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mt-6">
          {availableCards.map((c) => (
            <div
              key={c.id}
              onClick={() => selectCard(c)}
              className="border p-2 cursor-pointer"
            >
              <img src={c.images?.small} />
              <div className="text-xs">#{c.number}</div>
            </div>
          ))}
        </div>
      )}

      {/* FORM */}
      <div className="mt-4">
        <input
          className="border p-2 block"
          placeholder="État"
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
        />

        <input
          className="border p-2 block"
          placeholder="Prix"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <button
          className="bg-blue-500 text-white px-4 py-2 mt-2"
          onClick={addOrUpdateCard}
        >
        {editingId ? "Modifier la carte" : "Ajouter la carte"}
        </button>
      </div>

      {/* COLLECTION */}
      <div className="mt-10">
        {cards.map((c) => (
          <div key={c.id} className="border p-3 mt-2">
            <strong>{c.name} ({c.set})</strong>

            <div>#{c.number}</div>
            <div>Prix achat: {c.price}€</div>
            <div>Marché: {c.marketPrice}€</div>
<div className="flex gap-2 mt-2">
  <button
    onClick={() => editCard(c)}
    className="bg-yellow-500 text-white px-2 py-1"
  >
    Modifier
  </button>

  <button
    onClick={() => deleteCard(c.id)}
    className="bg-red-500 text-white px-2 py-1"
  >
    Supprimer
  </button>
</div>
            <div className="flex gap-2 mt-2">
              {c.frontImage && <img src={c.frontImage} className="w-20" />}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        💰 Total investi: {totalInvested} € <br />
        📈 Valeur: {totalMarketValue} € <br />
        {profit >= 0 ? "🟢" : "🔴"} {profit.toFixed(2)} €
      </div>
    </main>
  );
}