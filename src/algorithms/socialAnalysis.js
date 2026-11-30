import { CustomMaxHeap } from "../structures/CustomMaxHeap.js";
import { CustomQueue } from "../structures/CustomQueue.js";

/**
 * Calculates set intersection and union for two iterables.
 * @returns {{intersection: string[], unionSize: number, jaccard: number}}
 */
export function compareSets(firstValues, secondValues) {
  const first = new Set(firstValues);
  const second = new Set(secondValues);
  const intersection = [...first].filter((value) => second.has(value));
  const unionSize = first.size + second.size - intersection.length;
  return { intersection, unionSize, jaccard: unionSize ? intersection.length / unionSize : 0 };
}

/**
 * Finds second- (and optionally third-) degree candidates, ranking them by
 * mutual friends, Jaccard similarity, and shared interests in O(N log K).
 */
export function recommendFriends(graph, userId, limit = 5, options = {}) {
  const user = graph.getUser(userId);
  if (!user) throw new RangeError(`Kullanıcı bulunamadı: ${userId}`);
  const maxResults = Math.max(0, Math.floor(limit));
  if (maxResults === 0) return [];

  const { includeThirdDegree = false } = options;
  const candidateDepth = new Map();
  const queue = new CustomQueue();
  queue.enqueue([user.id, 0]);
  const visited = new Set([user.id]);

  while (!queue.isEmpty()) {
    const [currentId, depth] = queue.dequeue();
    if (depth >= (includeThirdDegree ? 3 : 2)) continue;
    const current = graph.getUser(currentId);
    for (const friendId of current.friends) {
      if (visited.has(friendId)) continue;
      visited.add(friendId);
      const nextDepth = depth + 1;
      queue.enqueue([friendId, nextDepth]);
      if (nextDepth >= 2 && !user.friends.has(friendId)) candidateDepth.set(friendId, nextDepth);
    }
  }

  const heap = new CustomMaxHeap((left, right) => {
    if (left.score !== right.score) return right.score - left.score;
    return right.user.name.localeCompare(left.user.name);
  });
  for (const [candidateId, degree] of candidateDepth) {
    const candidate = graph.getUser(candidateId);
    const { intersection: mutualIds, jaccard } = compareSets(user.friends, candidate.friends);
    const commonInterests = user.interests.filter((interest) => candidate.interests.includes(interest));
    const score = mutualIds.length * 3 + jaccard * 4 + commonInterests.length * 2 - (degree === 3 ? 0.5 : 0);
    heap.push({
      user: candidate,
      candidateId,
      degree,
      score,
      mutualFriendIds: mutualIds,
      mutualFriends: mutualIds.map((id) => graph.getUser(id).name),
      commonInterests,
      jaccard,
      reason: `${mutualIds.length} ortak arkadaş · %${Math.round(jaccard * 100)} Jaccard · ${commonInterests.length} ortak ilgi alanı`,
    });
    if (heap.size > maxResults) heap.pop();
  }

  const recommendations = [];
  while (heap.size) recommendations.push(heap.pop());
  return recommendations.sort((left, right) => right.score - left.score || left.user.name.localeCompare(right.user.name));
}

/**
 * Uses BFS to return the shortest user-id path, or null when disconnected.
 */
export function findConnectionPath(graph, sourceId, targetId) {
  const source = graph.getUser(sourceId);
  const target = graph.getUser(targetId);
  if (!source || !target) return null;
  if (source.id === target.id) return [source.id];

  const queue = new CustomQueue();
  const previous = new Map([[source.id, null]]);
  queue.enqueue(source.id);
  while (!queue.isEmpty()) {
    const currentId = queue.dequeue();
    for (const friendId of graph.getUser(currentId).friends) {
      if (previous.has(friendId)) continue;
      previous.set(friendId, currentId);
      if (friendId === target.id) {
        const path = [target.id];
        let current = target.id;
        while (previous.get(current) !== null) {
          current = previous.get(current);
          path.push(current);
        }
        return path.reverse();
      }
      queue.enqueue(friendId);
    }
  }
  return null;
}

/**
 * Returns connected components using breadth-first traversal in O(V + E).
 */
export function findCommunities(graph) {
  const visited = new Set();
  const communities = [];
  for (const user of graph.getUsers()) {
    if (visited.has(user.id)) continue;
    const queue = new CustomQueue();
    const community = [];
    visited.add(user.id);
    queue.enqueue(user.id);
    while (!queue.isEmpty()) {
      const currentId = queue.dequeue();
      community.push(currentId);
      for (const friendId of graph.getUser(currentId).friends) {
        if (visited.has(friendId)) continue;
        visited.add(friendId);
        queue.enqueue(friendId);
      }
    }
    communities.push(community);
  }
  return communities.sort((left, right) => right.length - left.length);
}

/**
 * Ranks users by degree centrality in O(V log V).
 */
export function getInfluencers(graph, limit = 5) {
  return graph.getUsers()
    .map((user) => ({ user, degree: user.friends.size }))
    .sort((left, right) => right.degree - left.degree || left.user.name.localeCompare(right.user.name))
    .slice(0, Math.max(0, Math.floor(limit)));
}
