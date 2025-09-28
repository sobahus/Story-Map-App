import { showMessage } from "../utils/helpers.js";
import { addStoryToIDB, getAllStoriesFromIDB, deleteStoryFromIDB, clearStoriesFromIDB, resetDatabase } from "../utils/idb.js";

class StoryPresenter {
  constructor(model, view) {
    this.model = model;
    this.view = view;
  }

  async loadStories() {
    try {
      const stories = await this.model.getStories();
      
      if (stories && stories.length > 0) {
        this.view.renderStories(stories);
      } else {
        this.view.renderStories([]);
      }
    } catch (error) {
      console.error('Error loading stories:', error);
      showMessage("Gagal memuat Story. Silakan coba lagi nanti.");
      this.view.renderStories([]);
    }
  }

  async saveStoryForOffline(story) {
    try {
      await addStoryToIDB(story);
      showMessage("Story berhasil disimpan!", "success");
    } catch (error) {
      console.error('Error saving story offline:', error);
      showMessage("Gagal menyimpan Story.", "error");
    }
  }

  async getOfflineStories() {
    try {
      return await getAllStoriesFromIDB();
    } catch (error) {
      console.error('Error getting stories:', error);
      showMessage("Gagal memuat Story.", "error");
      return [];
    }
  }

  async deleteOfflineStory(id) {
    try {
      await deleteStoryFromIDB(id);
      showMessage("Story berhasil dihapus!", "success");
    } catch (error) {
      console.error('Error deleting offline story:', error);
      showMessage("Gagal menghapus Story offline.", "error");
    }
  }

  async clearOfflineStories() {
    try {
      await clearStoriesFromIDB();
      showMessage("Semua Story berhasil dihapus!", "success");
    } catch (error) {
      console.error('Error clearing offline stories:', error);
      showMessage("Gagal menghapus Story.", "error");
    }
  }

  async resetDatabaseInstance() {
    try {
      await resetDatabase();
      showMessage("Database berhasil di-reset!", "success");
    } catch (error) {
      console.error('Error resetting database:', error);
      showMessage("Gagal reset database.", "error");
    }
  }
}

export default StoryPresenter;
