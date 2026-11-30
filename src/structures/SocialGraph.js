import { CustomHashTable } from "./CustomHashTable.js";
import { CustomSet } from "./CustomSet.js";

/**
 * User vertex in the social graph.
 */
export class UserNode {
  /**
   * Builds a user vertex and initializes its hash-backed adjacency set.
   * @param {{id: string, name: string, role?: string, city?: string, interests?: string[]}} options
   */
  constructor({ id, name, role = "Üye", city = "İstanbul", interests = [] }) {
    if (!id || !name) throw new TypeError("Kullanıcı için id ve name zorunludur.");
    this.id = String(id);
    this.name = String(name);
    this.role = String(role);
    this.city = String(city);
    this.interests = [...new Set(interests.map(String))];
    this.friends = new CustomSet();
  }
}

/**
 * Undirected social graph with hash-backed user and adjacency lookup.
 * Friendship checks are O(1) on average; storage is O(V + E).
 */
export class SocialGraph {
  constructor() {
    this.users = new CustomHashTable();
    this.edgeCount = 0;
  }

  /**
   * Adds a user exactly once.
   * @param {object|UserNode} user
   * @returns {boolean} Whether the user was added.
   */
  addUser(user) {
    const node = user instanceof UserNode ? user : new UserNode(user);
    if (this.users.has(node.id)) return false;
    this.users.set(node.id, node);
    return true;
  }

  /** Removes a user and all incident friendships. @param {string} userId @returns {boolean} */
  removeUser(userId) {
    const user = this.getUser(userId);
    if (!user) return false;
    for (const friendId of user.friends) this.removeFriendship(user.id, friendId);
    return this.users.delete(user.id);
  }

  /** Looks up a user by ID. @param {string} userId @returns {UserNode|undefined} */
  getUser(userId) {
    return this.users.get(String(userId));
  }

  /** Returns all graph vertices as an array. */
  getUsers() {
    return [...this.users.values()];
  }

  /** Returns a user's degree, or zero when the ID is unknown. @param {string} userId */
  getDegree(userId) {
    return this.getUser(userId)?.friends.size ?? 0;
  }

  /**
   * Creates an undirected edge between two existing, distinct users.
   * @param {string} firstId
   * @param {string} secondId
   * @returns {boolean} Whether a new friendship was created.
   */
  addFriendship(firstId, secondId) {
    const first = this.getUser(firstId);
    const second = this.getUser(secondId);
    if (!first || !second) throw new RangeError("Her iki kullanıcı da çizgede bulunmalıdır.");
    if (first.id === second.id || first.friends.has(second.id)) return false;
    first.friends.add(second.id);
    second.friends.add(first.id);
    this.edgeCount += 1;
    return true;
  }

  /**
   * Removes an undirected edge when it exists.
   * @param {string} firstId
   * @param {string} secondId
   * @returns {boolean} Whether a friendship was removed.
   */
  removeFriendship(firstId, secondId) {
    const first = this.getUser(firstId);
    const second = this.getUser(secondId);
    if (!first || !second || !first.friends.has(second.id)) return false;
    first.friends.delete(second.id);
    second.friends.delete(first.id);
    this.edgeCount -= 1;
    return true;
  }

  /** Checks one hash-backed adjacency set in expected O(1). @param {string} firstId @param {string} secondId */
  areFriends(firstId, secondId) {
    return this.getUser(firstId)?.friends.has(String(secondId)) ?? false;
  }

  get userCount() {
    return this.users.size;
  }

  get connectionCount() {
    return this.edgeCount;
  }
}
