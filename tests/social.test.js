import test from "node:test";
import assert from "node:assert/strict";
import { SocialGraph } from "../src/structures/SocialGraph.js";
import { CustomHashTable } from "../src/structures/CustomHashTable.js";
import { CustomSet } from "../src/structures/CustomSet.js";
import { CustomQueue } from "../src/structures/CustomQueue.js";
import { CustomMaxHeap } from "../src/structures/CustomMaxHeap.js";
import { compareSets, findCommunities, findConnectionPath, getInfluencers, recommendFriends } from "../src/algorithms/socialAnalysis.js";
import { createScenarioGraph } from "../src/data/scenarios.js";

function makeGraph(size = 6) {
  const graph = new SocialGraph();
  for (let index = 1; index <= size; index += 1) {
    graph.addUser({ id: String(index), name: `Kullanıcı ${index}`, role: "Mühendis", city: "İstanbul", interests: ["Yapay Zekâ", "Veri"] });
  }
  return graph;
}

test("hash table supports insert, overwrite, collision-safe lookup, and delete", () => {
  const table = new CustomHashTable(4);
  table.set("key", 1).set("another", 2).set("key", 3);
  assert.equal(table.get("key"), 3);
  assert.equal(table.get("another"), 2);
  assert.equal(table.size, 2);
  assert.equal(table.delete("key"), true);
  assert.equal(table.has("key"), false);
});

test("hash table grows while retaining every entry", () => {
  const table = new CustomHashTable(4);
  for (let index = 0; index < 500; index += 1) table.set(`id-${index}`, index);
  assert.equal(table.size, 500);
  assert.equal(table.get("id-499"), 499);
});

test("custom set provides unique membership and removal", () => {
  const set = new CustomSet(["a", "b", "a"]);
  assert.equal(set.size, 2);
  assert.equal(set.has("b"), true);
  assert.equal(set.delete("b"), true);
  assert.deepEqual(set.toArray(), ["a"]);
});

test("custom queue preserves FIFO order and empties correctly", () => {
  const queue = new CustomQueue();
  queue.enqueue("first");
  queue.enqueue("second");
  assert.equal(queue.dequeue(), "first");
  assert.equal(queue.dequeue(), "second");
  assert.equal(queue.dequeue(), undefined);
  assert.equal(queue.isEmpty(), true);
});

test("max heap returns items in descending comparator order", () => {
  const heap = new CustomMaxHeap();
  [3, 10, 1, 7].forEach((value) => heap.push(value));
  assert.deepEqual([heap.pop(), heap.pop(), heap.pop(), heap.pop()], [10, 7, 3, 1]);
});

test("graph adds users and rejects duplicate ids", () => {
  const graph = makeGraph(1);
  assert.equal(graph.userCount, 1);
  assert.equal(graph.addUser({ id: "1", name: "Duplicate" }), false);
  assert.equal(graph.userCount, 1);
});

test("friendships are undirected, unique, and adjacency checks are constant-time hash lookups", () => {
  const graph = makeGraph(2);
  assert.equal(graph.addFriendship("1", "2"), true);
  assert.equal(graph.addFriendship("1", "2"), false);
  assert.equal(graph.areFriends("2", "1"), true);
  assert.equal(graph.getDegree("1"), 1);
});

test("graph rejects missing endpoints and self friendships", () => {
  const graph = makeGraph(2);
  assert.throws(() => graph.addFriendship("1", "missing"), /bulunmalıdır/);
  assert.equal(graph.addFriendship("1", "1"), false);
  assert.equal(graph.connectionCount, 0);
});

test("removing a friendship updates both adjacency sets and edge count", () => {
  const graph = makeGraph(2);
  graph.addFriendship("1", "2");
  assert.equal(graph.removeFriendship("1", "2"), true);
  assert.equal(graph.areFriends("1", "2"), false);
  assert.equal(graph.areFriends("2", "1"), false);
  assert.equal(graph.connectionCount, 0);
});

test("removing a user also removes all incident edges", () => {
  const graph = makeGraph(3);
  graph.addFriendship("1", "2");
  graph.addFriendship("1", "3");
  assert.equal(graph.removeUser("1"), true);
  assert.equal(graph.userCount, 2);
  assert.equal(graph.connectionCount, 0);
  assert.equal(graph.getDegree("2"), 0);
});

test("Jaccard comparison returns exact intersection and union ratio", () => {
  const result = compareSets(["a", "b", "c"], ["b", "c", "d"]);
  assert.deepEqual(result.intersection.sort(), ["b", "c"]);
  assert.equal(result.unionSize, 4);
  assert.equal(result.jaccard, 0.5);
});

test("recommendations report mutual friends, Jaccard, interest bonus, and reason", () => {
  const graph = makeGraph(5);
  graph.addFriendship("1", "2");
  graph.addFriendship("1", "3");
  graph.addFriendship("2", "4");
  graph.addFriendship("3", "4");
  graph.addFriendship("4", "5");
  const [recommendation] = recommendFriends(graph, "1", 5);
  assert.equal(recommendation.candidateId, "4");
  assert.deepEqual(recommendation.mutualFriends.sort(), ["Kullanıcı 2", "Kullanıcı 3"]);
  assert.equal(recommendation.jaccard, 2 / 3);
  assert.match(recommendation.reason, /2 ortak arkadaş · %67 Jaccard · 2 ortak ilgi alanı/);
});

test("recommendation ranking excludes existing friends and respects the result limit", () => {
  const graph = makeGraph(6);
  graph.addFriendship("1", "2");
  graph.addFriendship("1", "3");
  graph.addFriendship("2", "4");
  graph.addFriendship("3", "4");
  graph.addFriendship("2", "5");
  graph.addFriendship("3", "6");
  const results = recommendFriends(graph, "1", 1);
  assert.equal(results.length, 1);
  assert.equal(results[0].candidateId, "4");
  assert.ok(results.every((item) => !graph.areFriends("1", item.candidateId)));
});

test("third-degree recommendations are optional and identify candidate distance", () => {
  const graph = makeGraph(4);
  graph.addFriendship("1", "2");
  graph.addFriendship("2", "3");
  graph.addFriendship("3", "4");
  assert.deepEqual(recommendFriends(graph, "1", 5).map((item) => item.candidateId), ["3"]);
  const expanded = recommendFriends(graph, "1", 5, { includeThirdDegree: true });
  assert.equal(expanded.find((item) => item.candidateId === "4").degree, 3);
});

test("recommendations reject an unknown profile", () => {
  assert.throws(() => recommendFriends(makeGraph(1), "unknown"), /Kullanıcı bulunamadı/);
});

test("BFS returns a shortest connection path", () => {
  const graph = makeGraph(5);
  graph.addFriendship("1", "2");
  graph.addFriendship("2", "3");
  graph.addFriendship("3", "5");
  graph.addFriendship("1", "4");
  graph.addFriendship("4", "5");
  assert.deepEqual(findConnectionPath(graph, "1", "5"), ["1", "4", "5"]);
});

test("BFS handles same-user and disconnected endpoints", () => {
  const graph = makeGraph(3);
  graph.addFriendship("1", "2");
  assert.deepEqual(findConnectionPath(graph, "1", "1"), ["1"]);
  assert.equal(findConnectionPath(graph, "1", "3"), null);
  assert.equal(findConnectionPath(graph, "1", "missing"), null);
});

test("community detection finds independent connected components", () => {
  const graph = makeGraph(6);
  graph.addFriendship("1", "2");
  graph.addFriendship("2", "3");
  graph.addFriendship("4", "5");
  const normalized = findCommunities(graph).map((group) => group.sort()).sort((a, b) => a[0].localeCompare(b[0]));
  assert.deepEqual(normalized, [["1", "2", "3"], ["4", "5"], ["6"]]);
});

test("influencer ranking orders users by degree centrality", () => {
  const graph = makeGraph(4);
  graph.addFriendship("1", "2");
  graph.addFriendship("1", "3");
  graph.addFriendship("1", "4");
  graph.addFriendship("2", "3");
  assert.equal(getInfluencers(graph, 1)[0].user.id, "1");
  assert.equal(getInfluencers(graph, 1)[0].degree, 3);
});

test("10,000-user sparse graph supports recommendations, BFS, and communities", () => {
  const { graph } = createScenarioGraph("large");
  assert.equal(graph.userCount, 10000);
  assert.ok(graph.connectionCount > 10000);
  assert.ok(recommendFriends(graph, "user-00001", 10).length > 0);
  assert.ok(findConnectionPath(graph, "user-00001", "user-00021").length > 1);
  assert.equal(findCommunities(graph).length, 100);
});
