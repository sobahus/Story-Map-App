import {
  fetchStories,
  addStory as apiAddStory,
  loginUser,
  registerUser as apiRegisterUser,
} from "../utils/api.js";
import { saveAuthToken, removeAuthToken } from "../utils/authentication.js";
import { showMessage } from "../utils/helpers.js";

class StoryModel {
  constructor() {
    this.stories = [];
  }

  async getStories() {
    try {
      this.stories = await fetchStories();
      return this.stories;
    } catch (error) {
      showMessage(`Gagal mengambil cerita: ${error.message}`);
      return [];
    }
  }

  async addNewStory(description, photo, lat, lon) {
    try {
      const response = await apiAddStory(description, photo, lat, lon);
      return response;
    } catch (error) {
      showMessage(`Gagal menambahkan cerita: ${error.message}`);
      throw error;
    }
  }

  async login(email, password) {
    try {
      const response = await loginUser(email, password);
      saveAuthToken(response.loginResult.token);
      return response;
    } catch (error) {
      showMessage(`Gagal login: ${error.message}`);
      throw error;
    }
  }

  async register(name, email, password) {
    try {
      const response = await apiRegisterUser(name, email, password);
      return response;
    } catch (error) {
      showMessage(`Gagal registrasi: ${error.message}`);
      throw error;
    }
  }

  logout() {
    removeAuthToken();
  }
}

export default StoryModel;
