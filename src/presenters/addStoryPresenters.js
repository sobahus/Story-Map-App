import { showMessage } from "../utils/helpers.js";

class AddStoryPresenter {
  constructor(model, view, router) {
    this.model = model;
    this.view = view;
    this.router = router;
    this.view.bindAddStory(this.handleAddStory.bind(this));
  }

  async handleAddStory(formData) {
    try {
      await this.model.addNewStory(
        formData.description,
        formData.photo,
        formData.lat,
        formData.lon
      );
      showMessage("Cerita berhasil ditambahkan!");
      this.view.resetForm();
      this.router.navigate("#/stories");
    } catch (error) {
      showMessage(`Gagal menambahkan story: ${error.message}`);
    } finally {
    }
  }
}

export default AddStoryPresenter;
