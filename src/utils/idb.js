import { openDB, deleteDB } from 'idb';

const DB_NAME = 'storymap-db';
const DB_VERSION = 2; 
const STORY_STORE = 'stories';
const CACHE_STORE = 'cachedStories';

export async function getDB() {
  try {
    return openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion) {
        console.log(`Upgrading database from version ${oldVersion} to ${newVersion}`);
        
        // Delete old stores if they exist
        if (db.objectStoreNames.contains(STORY_STORE)) {
          db.deleteObjectStore(STORY_STORE);
        }
        if (db.objectStoreNames.contains(CACHE_STORE)) {
          db.deleteObjectStore(CACHE_STORE);
        }
        
        // Create new stores
        db.createObjectStore(STORY_STORE, { keyPath: 'id' });
        db.createObjectStore(CACHE_STORE, { keyPath: 'id' });
        
        console.log('Database stores created successfully');
      },
      blocked() {
        console.log('Database upgrade blocked');
      },
      blocking() {
        console.log('Database is blocking upgrade');
      },
    });
  } catch (error) {
    console.error('Error opening database:', error);
    throw error;
  }
}

// STORIES
export async function addStoryToIDB(story) {
  const db = await getDB();
  return db.put(STORY_STORE, story);
}
export async function getAllStoriesFromIDB() {
  const db = await getDB();
  return db.getAll(STORY_STORE);
}
export async function isStoryInIDB(id) {
  const db = await getDB();
  return !!(await db.get(STORY_STORE, id));
}
export async function deleteStoryFromIDB(id) {
  const db = await getDB();
  return db.delete(STORY_STORE, id);
}

export async function clearStoriesFromIDB() {
  const db = await getDB();
  return db.clear(STORY_STORE);
}

// CACHE
export async function cacheStory(story) {
  const db = await getDB();
  return db.put(CACHE_STORE, story);
}
export async function getCachedStory(id) {
  const db = await getDB();
  return db.get(CACHE_STORE, id);
}
export async function getAllCachedStories() {
  const db = await getDB();
  return db.getAll(CACHE_STORE);
}
export async function clearCachedStories() {
  const db = await getDB();
  return db.clear(CACHE_STORE);
}

export async function resetDatabase() {
  try {
    // Delete the database completely
    await deleteDB(DB_NAME);
    console.log('Database deleted successfully');
    
    // Recreate the database
    const db = await getDB();
    console.log('Database recreated successfully');
    return db;
  } catch (error) {
    console.error('Error resetting database:', error);
    throw error;
  }
} 