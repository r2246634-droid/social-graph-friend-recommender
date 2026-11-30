import { SocialGraph } from "../structures/SocialGraph.js";

const roles = ["Yazılım Mühendisi", "Veri Bilimci", "Ürün Tasarımcısı", "Ürün Yöneticisi", "Akademisyen"];
const cities = ["İstanbul", "Ankara", "İzmir", "Eskişehir", "Bursa", "Antalya"];
const interests = ["Yapay Zekâ", "Açık Kaynak", "Ürün Tasarımı", "Girişimcilik", "Veri", "Koşu", "Müzik", "Teknoloji"];
const names = ["Ali", "Zeynep", "Mert", "Elif", "Deniz", "Ece", "Can", "Ada", "Emre", "Selin", "Arda", "Duru", "Kerem", "İpek", "Bora", "Lara"];

export const scenarios = {
  university: { label: "Üniversite & Teknoloji Topluluğu", count: 36, seed: 11 },
  professional: { label: "Çoklu Şehir Profesyonel Ağı", count: 72, seed: 23 },
  small: { label: "100 Kullanıcı", count: 100, seed: 37 },
  large: { label: "10.000 Kullanıcı", count: 10000, seed: 53 },
};

function randomFor(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Creates a deterministic sparse graph. Small clusters form realistic,
 * traversable communities without making large scenarios dense.
 */
export function createScenarioGraph(scenarioKey = "university") {
  const scenario = scenarios[scenarioKey] ?? scenarios.university;
  const random = randomFor(scenario.seed);
  const graph = new SocialGraph();
  for (let index = 0; index < scenario.count; index += 1) {
    const serial = String(index + 1).padStart(5, "0");
    const interestCount = 2 + Math.floor(random() * 2);
    const userInterests = new Set();
    while (userInterests.size < interestCount) userInterests.add(interests[Math.floor(random() * interests.length)]);
    graph.addUser({
      id: `user-${serial}`,
      name: `${names[index % names.length]} ${serial}`,
      role: roles[Math.floor(random() * roles.length)],
      city: cities[Math.floor(random() * cities.length)],
      interests: [...userInterests],
    });
  }

  const clusterSize = scenario.count <= 100 ? 12 : 100;
  for (let index = 0; index < scenario.count; index += 1) {
    const clusterStart = Math.floor(index / clusterSize) * clusterSize;
    const clusterEnd = Math.min(clusterStart + clusterSize, scenario.count);
    const clusterLength = clusterEnd - clusterStart;
    for (const offset of [1, 4]) {
      if (offset >= clusterLength) continue;
      const neighbor = clusterStart + ((index - clusterStart + offset) % clusterLength);
      if (neighbor > index) graph.addFriendship(`user-${String(index + 1).padStart(5, "0")}`, `user-${String(neighbor + 1).padStart(5, "0")}`);
    }
  }
  return { graph, scenario, random };
}
