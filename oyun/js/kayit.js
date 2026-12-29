import { coz } from './paket.js';

const ON_EK = 'karalama.mac.';
const bellek = new Map();

// Aynı raundun yollanmış payı, yalnız tamamlanmış raundu tutan kayıttan ileridedir.
const sira = ({ mac, taslak }) => mac.rauntlar.length * 2 + Number(!taslak);

export function kayitOku(id) {
  const yerel = bellek.get(id);
  try {
    const ham = localStorage.getItem(ON_EK + id);
    if (!ham || ham === yerel?.ham) return yerel;
    const taraf = ham[0];
    const taslak = ham[1] === '!';
    const paket = ham.slice(2);
    const mac = coz(paket, { taslak });
    const kayit = { taraf, paket, mac, ham, taslak };
    if (mac?.id === id && (taslak || ham[1] === ':') && (taraf === 'a' || taraf === 'b') &&
        (!yerel || sira(kayit) >= sira(yerel))) {
      bellek.set(id, kayit);
      return kayit;
    }
  } catch {
    // Safari ve özel tarayıcı ayarları saklamayı tümden kapatabilir.
  }
  return yerel;
}

export function kayitYaz(mac, taraf, paket, { taslak = false } = {}) {
  const ham = taraf + (taslak ? '!' : ':') + paket;
  bellek.set(mac.id, { mac, taraf, paket, ham, taslak });
  try {
    localStorage.setItem(ON_EK + mac.id, ham);
    return true;
  } catch {
    return false;
  }
}

export function surenMaclar() {
  try {
    for (const anahtar of Object.keys(localStorage)) {
      if (anahtar.startsWith(ON_EK)) kayitOku(anahtar.slice(ON_EK.length));
    }
  } catch {
    // Açık oturumdaki maçlar bellekte kalır.
  }
  return [...bellek.values()].filter(({ mac, taslak }) => mac.bekleyen || taslak).reverse();
}
