import { SocialGraph } from "./src/structures/SocialGraph.js";
import { createScenarioGraph, scenarios } from "./src/data/scenarios.js";
import { findCommunities, findConnectionPath, getInfluencers, recommendFriends } from "./src/algorithms/socialAnalysis.js";

const palette = ["#9a84ff", "#ff8c73", "#50d6bc", "#63a6ff", "#efc765", "#ee7caf", "#8bd37c", "#b698f2"];
const graphCache = new Map();
let graph;
let activeScenario = "university";
let activeUserId;
let currentPath = null;
let communities = [];
let toastTimer;
let benchmarkGraphs;

const $ = (selector) => document.querySelector(selector);
const elements = {
  scenarioSelect: $("#scenarioSelect"),
  profileSelect: $("#profileSelect"),
  profileCard: $("#profileCard"),
  friendsList: $("#friendsList"),
  friendCount: $("#friendCount"),
  friendSelect: $("#friendSelect"),
  pathTarget: $("#pathTarget"),
  pathResult: $("#pathResult"),
  recommendations: $("#recommendationsList"),
  networkMap: $("#networkMap"),
  mapEdges: $("#mapEdges"),
  mapHighlights: $("#mapHighlights"),
  mapNodes: $("#mapNodes"),
  mapSubtitle: $("#mapSubtitle"),
  mapUserCount: $("#mapUserCount"),
  mapEmpty: $("#mapEmpty"),
  mapNotice: $("#mapNotice"),
  communityCount: $("#communityCount"),
  statUsers: $("#statUsers"),
  statEdges: $("#statEdges"),
  influencers: $("#influencersList"),
  toast: $("#toast"),
  search: $("#userSearch"),
  searchResults: $("#searchResults"),
};

const iconNames = ["◈", "✳", "⌘", "◌", "△", "✦"];
const uniqueOption = (select, value, label) => {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  select.append(option);
};

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("visible"), 2500);
}

function avatar(name, className = "avatar") {
  const node = document.createElement("span");
  node.className = className;
  node.textContent = name.split(/\s+/).filter((part) => !/^\d+$/.test(part))
    .map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase();
  return node;
}

function resetGraph(scenarioKey) {
  activeScenario = scenarioKey;
  if (!graphCache.has(scenarioKey)) graphCache.set(scenarioKey, createScenarioGraph(scenarioKey).graph);
  graph = graphCache.get(scenarioKey);
  const users = graph.getUsers();
  activeUserId = users[0]?.id;
  currentPath = null;
  elements.pathResult.textContent = "Bir hedef seçerek bağlantı zincirini keşfet.";
  populateSelectors();
  updateDashboard();
}

function populateSelectors() {
  const users = graph.getUsers();
  elements.profileSelect.replaceChildren();
  elements.friendSelect.replaceChildren();
  elements.pathTarget.replaceChildren();
  uniqueOption(elements.friendSelect, "", "Kişi seç…");
  uniqueOption(elements.pathTarget, "", "Hedef kişi seç…");
  const fragment = document.createDocumentFragment();
  for (const user of users) {
    const option = document.createElement("option");
    option.value = user.id;
    option.textContent = `${user.name} · ${user.city}`;
    fragment.append(option);
  }
  elements.profileSelect.append(fragment);
  elements.profileSelect.value = activeUserId ?? "";
  refreshRelationshipSelectors();
}

function refreshRelationshipSelectors() {
  const user = graph.getUser(activeUserId);
  const currentFriend = elements.friendSelect.value;
  const currentTarget = elements.pathTarget.value;
  elements.friendSelect.replaceChildren();
  uniqueOption(elements.friendSelect, "", "Kişi seç…");
  elements.pathTarget.replaceChildren();
  uniqueOption(elements.pathTarget, "", "Hedef kişi seç…");
  for (const person of graph.getUsers()) {
    if (person.id !== activeUserId && !user?.friends.has(person.id)) {
      uniqueOption(elements.friendSelect, person.id, `${person.name} · ${person.city}`);
    }
    if (person.id !== activeUserId) uniqueOption(elements.pathTarget, person.id, `${person.name} · ${person.city}`);
  }
  if ([...elements.friendSelect.options].some((option) => option.value === currentFriend)) elements.friendSelect.value = currentFriend;
  if ([...elements.pathTarget.options].some((option) => option.value === currentTarget)) elements.pathTarget.value = currentTarget;
}

function updateDashboard() {
  const selected = graph.getUser(activeUserId);
  if (!selected) return;
  communities = findCommunities(graph);
  renderProfile(selected);
  renderFriends(selected);
  renderRecommendations(selected);
  renderStats();
  renderMap(selected);
  refreshRelationshipSelectors();
  elements.mapUserCount.textContent = graph.userCount.toLocaleString("tr-TR");
  elements.statUsers.textContent = graph.userCount.toLocaleString("tr-TR");
  elements.statEdges.textContent = graph.connectionCount.toLocaleString("tr-TR");
  elements.communityCount.textContent = communities.length.toLocaleString("tr-TR");
  elements.mapSubtitle.textContent = `${selected.name} ve çevresindeki bağlantılar`;
  elements.profileSelect.value = activeUserId;
}

function renderProfile(user) {
  const card = document.createElement("div");
  card.className = "profile-card";
  const cover = document.createElement("div");
  cover.className = "profile-cover";
  const profileAvatar = avatar(user.name, "profile-avatar");
  const details = document.createElement("div");
  details.className = "profile-details";
  const name = document.createElement("h2");
  name.textContent = user.name;
  const role = document.createElement("p");
  role.textContent = user.role;
  const meta = document.createElement("div");
  meta.className = "profile-meta";
  meta.textContent = `⌖  ${user.city}  ·  ${user.friends.size} bağlantı`;
  const tags = document.createElement("div");
  tags.className = "interest-tags";
  for (const interest of user.interests.slice(0, 3)) {
    const tag = document.createElement("span");
    tag.textContent = interest;
    tags.append(tag);
  }
  details.append(name, role, meta, tags);
  card.append(cover, profileAvatar, details);
  elements.profileCard.replaceChildren(card);
}

function renderFriends(user) {
  elements.friendCount.textContent = user.friends.size;
  const list = document.createElement("div");
  list.className = "friends-items";
  const friends = [...user.friends].map((id) => graph.getUser(id)).filter(Boolean)
    .sort((left, right) => left.name.localeCompare(right.name)).slice(0, 60);
  if (!friends.length) {
    const empty = document.createElement("p");
    empty.className = "empty-copy";
    empty.textContent = "Henüz arkadaş yok. Yeni bağlantılar ekle.";
    list.append(empty);
  }
  for (const friend of friends) {
    const row = document.createElement("div");
    row.className = "friend-row";
    const person = document.createElement("button");
    person.type = "button";
    person.className = "person-button";
    person.append(avatar(friend.name, "mini-avatar"));
    const details = document.createElement("span");
    details.className = "friend-details";
    const friendName = document.createElement("b");
    friendName.textContent = friend.name;
    const friendRole = document.createElement("small");
    friendRole.textContent = friend.role;
    details.append(friendName, friendRole);
    person.append(details);
    person.addEventListener("click", () => selectUser(friend.id));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-friend";
    remove.title = `${friend.name} arkadaşlıktan çıkar`;
    remove.setAttribute("aria-label", remove.title);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      graph.removeFriendship(user.id, friend.id);
      currentPath = null;
      updateDashboard();
      showToast(`${friend.name} arkadaş listesinden çıkarıldı.`);
    });
    row.append(person, remove);
    list.append(row);
  }
  elements.friendsList.replaceChildren(list);
}

function renderRecommendations(user) {
  const recommendations = recommendFriends(graph, user.id, 5);
  const list = document.createElement("div");
  if (!recommendations.length) {
    const empty = document.createElement("p");
    empty.className = "empty-copy recommendation-empty";
    empty.textContent = "Henüz öneri yok. Yeni arkadaşlıklar kurarak ağı genişlet.";
    list.append(empty);
  }
  recommendations.forEach((recommendation, index) => {
    const item = document.createElement("article");
    item.className = "recommendation-item";
    item.append(avatar(recommendation.user.name, `recommend-avatar avatar-${index % 4}`));
    const details = document.createElement("div");
    details.className = "recommend-details";
    const name = document.createElement("button");
    name.type = "button";
    name.className = "recommend-name";
    name.textContent = recommendation.user.name;
    name.addEventListener("click", () => selectUser(recommendation.candidateId));
    const role = document.createElement("small");
    role.textContent = `${recommendation.user.role} · ${recommendation.user.city}`;
    const reason = document.createElement("span");
    reason.className = "recommend-reason";
    reason.textContent = recommendation.reason;
    const mutual = document.createElement("span");
    mutual.className = "mutual-names";
    mutual.textContent = recommendation.mutualFriends.length
      ? `Ortak: ${recommendation.mutualFriends.slice(0, 2).join(", ")}${recommendation.mutualFriends.length > 2 ? ` +${recommendation.mutualFriends.length - 2}` : ""}`
      : "Yeni bir bağlantı keşfet";
    details.append(name, role, reason, mutual);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "recommend-add";
    add.title = "Arkadaş ekle";
    add.setAttribute("aria-label", `${recommendation.user.name} arkadaş olarak ekle`);
    add.textContent = "＋";
    add.addEventListener("click", () => {
      if (graph.addFriendship(user.id, recommendation.candidateId)) {
        currentPath = null;
        updateDashboard();
        showToast(`${recommendation.user.name} arkadaş olarak eklendi.`);
      }
    });
    item.append(details, add);
    list.append(item);
  });
  elements.recommendations.replaceChildren(list);
}

function renderStats() {
  const influencers = getInfluencers(graph, 3);
  const list = document.createElement("div");
  influencers.forEach(({ user, degree }, index) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "influencer";
    item.append(avatar(user.name, "influencer-avatar"));
    const name = document.createElement("span");
    name.textContent = user.name;
    const score = document.createElement("b");
    score.textContent = String(degree);
    item.append(name, score);
    item.title = `${degree} bağlantı`;
    item.addEventListener("click", () => selectUser(user.id));
    if (index === 0) item.classList.add("top-influencer");
    list.append(item);
  });
  elements.influencers.replaceChildren(list);
}

function renderMap(user) {
  const maxVisible = 520;
  const relevantIds = new Set([user.id, ...user.friends, ...recommendFriends(graph, user.id, 12).map((item) => item.candidateId)]);
  const allUsers = graph.getUsers();
  const shown = allUsers.length <= maxVisible
    ? allUsers
    : [...allUsers.filter((item) => relevantIds.has(item.id)), ...allUsers.filter((item) => !relevantIds.has(item.id)).slice(0, Math.max(0, maxVisible - relevantIds.size))].slice(0, maxVisible);
  const positionById = new Map();
  const indexById = new Map(allUsers.map((item, index) => [item.id, index]));
  const communityById = new Map();
  communities.forEach((community, index) => community.forEach((id) => communityById.set(id, index)));
  shown.forEach((node) => {
    const index = indexById.get(node.id);
    const community = communityById.get(node.id) ?? 0;
    const angle = index * 2.399963229728653 + community * 0.41;
    const radius = 30 + Math.sqrt(index / Math.max(1, allUsers.length - 1)) * 250;
    positionById.set(node.id, { x: 380 + Math.cos(angle) * Math.min(290, radius), y: 295 + Math.sin(angle) * Math.min(220, radius * 0.76) });
  });

  const edges = document.createDocumentFragment();
  const highlights = document.createDocumentFragment();
  const nodeElements = document.createDocumentFragment();
  const highlightedPath = currentPath ? new Set(currentPath.slice(1).map((id, index) => `${currentPath[index]}|${id}`)) : new Set();
  const recommendations = new Set(recommendFriends(graph, user.id, 12).map((item) => item.candidateId));
  for (const node of shown) {
    const point = positionById.get(node.id);
    for (const friendId of node.friends) {
      const friendPoint = positionById.get(friendId);
      if (!friendPoint || node.id > friendId) continue;
      const edge = document.createElementNS("http://www.w3.org/2000/svg", "line");
      edge.setAttribute("x1", point.x);
      edge.setAttribute("y1", point.y);
      edge.setAttribute("x2", friendPoint.x);
      edge.setAttribute("y2", friendPoint.y);
      edge.setAttribute("class", "map-edge");
      edges.append(edge);
      if (highlightedPath.has(`${node.id}|${friendId}`) || highlightedPath.has(`${friendId}|${node.id}`)) {
        const pathEdge = edge.cloneNode();
        pathEdge.setAttribute("class", "path-edge");
        highlights.append(pathEdge);
      }
    }
    if (user.friends.has(node.id) || recommendations.has(node.id)) {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", positionById.get(user.id).x);
      line.setAttribute("y1", positionById.get(user.id).y);
      line.setAttribute("x2", point.x);
      line.setAttribute("y2", point.y);
      line.setAttribute("class", recommendations.has(node.id) ? "suggested-edge" : "friend-edge");
      highlights.append(line);
    }
  }

  shown.forEach((node, index) => {
    const point = positionById.get(node.id);
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const isActive = node.id === user.id;
    const isFriend = user.friends.has(node.id);
    const isSuggested = recommendations.has(node.id);
    group.setAttribute("class", `map-node${isActive ? " active-node" : ""}${isFriend ? " friend-node" : ""}${isSuggested ? " suggested-node" : ""}`);
    group.setAttribute("transform", `translate(${point.x} ${point.y})`);
    group.setAttribute("tabindex", "0");
    group.setAttribute("role", "button");
    group.setAttribute("aria-label", `${node.name}, ${node.role}, ${node.city}`);
    const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
    title.textContent = `${node.name} · ${node.role} · ${node.city}`;
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("r", isActive ? "8" : isFriend ? "6" : "4.5");
    circle.setAttribute("fill", isActive ? "#faf7ff" : isFriend ? "#50d6bc" : isSuggested ? "#efc765" : palette[(communityById.get(node.id) ?? 0) % palette.length]);
    if (isActive) circle.setAttribute("filter", "url(#nodeGlow)");
    group.append(title, circle);
    if (isActive || index < 22) {
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("y", isActive ? "-14" : "13");
      label.textContent = node.name.split(" ")[0];
      group.append(label);
    }
    group.addEventListener("click", () => selectUser(node.id));
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") selectUser(node.id);
    });
    nodeElements.append(group);
  });
  elements.mapEdges.replaceChildren(edges);
  elements.mapHighlights.replaceChildren(highlights);
  elements.mapNodes.replaceChildren(nodeElements);
  elements.mapNotice.hidden = allUsers.length <= maxVisible;
  elements.mapNotice.textContent = `Haritada ${shown.length} / ${allUsers.length.toLocaleString("tr-TR")} profil gösteriliyor`;
}

function renderPath(path) {
  currentPath = path;
  if (!path) {
    elements.pathResult.textContent = "Bu iki kişi arasında bağlantı yolu bulunamadı.";
    elements.pathResult.classList.add("path-not-found");
  } else {
    const labels = path.map((id) => graph.getUser(id).name);
    const degrees = path.length - 1;
    elements.pathResult.replaceChildren();
    const summary = document.createElement("b");
    summary.textContent = degrees === 0 ? "Aynı profil" : `${degrees}. derece bağlantı`;
    const chain = document.createElement("span");
    chain.textContent = labels.join(" → ");
    elements.pathResult.append(summary, chain);
    elements.pathResult.classList.remove("path-not-found");
  }
  renderMap(graph.getUser(activeUserId));
}

function selectUser(userId) {
  if (!graph.getUser(userId)) return;
  activeUserId = userId;
  currentPath = null;
  updateDashboard();
}

function fillSearchResults(query) {
  const normalized = query.trim().toLocaleLowerCase("tr-TR");
  elements.searchResults.replaceChildren();
  if (!normalized) {
    elements.searchResults.hidden = true;
    return;
  }
  const matches = graph.getUsers().filter((user) => `${user.name} ${user.role} ${user.city}`.toLocaleLowerCase("tr-TR").includes(normalized)).slice(0, 8);
  for (const user of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.append(avatar(user.name, "mini-avatar"));
    const label = document.createElement("span");
    label.textContent = `${user.name} · ${user.city}`;
    button.append(label);
    button.addEventListener("click", () => {
      selectUser(user.id);
      elements.search.value = "";
      elements.searchResults.hidden = true;
    });
    elements.searchResults.append(button);
  }
  if (!matches.length) {
    const empty = document.createElement("span");
    empty.className = "search-empty";
    empty.textContent = "Eşleşme bulunamadı";
    elements.searchResults.append(empty);
  }
  elements.searchResults.hidden = false;
}

function benchmarkGraph(sizeKey) {
  if (!benchmarkGraphs) benchmarkGraphs = new Map();
  if (!benchmarkGraphs.has(sizeKey)) benchmarkGraphs.set(sizeKey, createScenarioGraph(sizeKey).graph);
  return benchmarkGraphs.get(sizeKey);
}

function measure(callback) {
  const start = performance.now();
  callback();
  return performance.now() - start;
}

function formatDuration(milliseconds) {
  if (milliseconds < 1) return `${milliseconds.toFixed(2)} ms`;
  if (milliseconds < 10) return `${milliseconds.toFixed(1)} ms`;
  return `${Math.round(milliseconds)} ms`;
}

function runBenchmarks() {
  const button = $("#runBenchmarks");
  button.disabled = true;
  button.firstChild.textContent = "Ölçülüyor ";
  $("#benchmarkStatus").textContent = "Ağlar hazırlanıyor ve algoritmalar ölçülüyor…";
  requestAnimationFrame(() => setTimeout(() => {
    try {
      const results = [];
      for (const [key, label] of [["small", "100"], ["large", "10k"]]) {
        const sample = benchmarkGraph(key);
        const users = sample.getUsers();
        const source = users[0];
        const target = users[Math.min(20, users.length - 1)];
        const recommendationTime = measure(() => recommendFriends(sample, source.id, 10));
        const pathTime = measure(() => findConnectionPath(sample, source.id, target.id));
        const communityTime = measure(() => findCommunities(sample));
        results.push({ label, recommendationTime, pathTime, communityTime });
      }
      const labels = [["Öneri · 2-hop + Jaccard", "recommendationTime"], ["En kısa yol · BFS", "pathTime"], ["Topluluk · BFS", "communityTime"]];
      const body = $("#benchmarkRows");
      body.replaceChildren();
      labels.forEach(([label, key]) => {
        const row = document.createElement("tr");
        const name = document.createElement("td");
        name.textContent = label;
        row.append(name);
        results.forEach((result) => {
          const value = document.createElement("td");
          value.textContent = formatDuration(result[key]);
          row.append(value);
        });
        body.append(row);
      });
      $("#benchmarkStatus").textContent = `Tamamlandı · ${new Date().toLocaleTimeString("tr-TR")} · performance.now()`;
    } catch (error) {
      $("#benchmarkStatus").textContent = `Benchmark başarısız: ${error.message}`;
      showToast("Performans testi tamamlanamadı.");
    } finally {
      button.disabled = false;
      button.innerHTML = 'Yeniden çalıştır <span>↗</span>';
    }
  }, 20));
}

function initialize() {
  for (const [key, scenario] of Object.entries(scenarios)) uniqueOption(elements.scenarioSelect, key, scenario.label);
  elements.scenarioSelect.value = activeScenario;
  elements.scenarioSelect.addEventListener("change", (event) => resetGraph(event.target.value));
  elements.profileSelect.addEventListener("change", (event) => selectUser(event.target.value));
  elements.search.addEventListener("input", (event) => fillSearchResults(event.target.value));
  document.addEventListener("click", (event) => {
    if (!elements.searchResults.contains(event.target) && event.target !== elements.search) elements.searchResults.hidden = true;
  });

  $("#addUserForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    if (!name) return;
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    graph.addUser({
      id,
      name,
      role: String(form.get("role")).trim() || "Topluluk Üyesi",
      city: String(form.get("city")).trim() || "İstanbul",
      interests: String(form.get("interests")).split(",").map((value) => value.trim()).filter(Boolean),
    });
    populateSelectors();
    selectUser(id);
    event.currentTarget.reset();
    showToast(`${name} ağa eklendi.`);
  });

  $("#addFriendForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const friendId = elements.friendSelect.value;
    if (!friendId) return;
    if (graph.addFriendship(activeUserId, friendId)) {
      currentPath = null;
      updateDashboard();
      showToast(`${graph.getUser(friendId).name} arkadaş olarak eklendi.`);
    }
  });

  $("#pathForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const targetId = elements.pathTarget.value;
    if (!targetId) return;
    renderPath(findConnectionPath(graph, activeUserId, targetId));
  });
  $("#resetPath").addEventListener("click", () => {
    currentPath = null;
    elements.pathResult.textContent = "Bir hedef seçerek bağlantı zincirini keşfet.";
    elements.pathResult.classList.remove("path-not-found");
    renderMap(graph.getUser(activeUserId));
  });
  $("#runBenchmarks").addEventListener("click", runBenchmarks);
  resetGraph(activeScenario);
}

initialize();
