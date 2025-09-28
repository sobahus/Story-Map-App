import { showMessage, showError, showSuccess } from "../utils/helpers.js";

class RegisterPresenter {
  constructor(model, view, router) {
    this.model = model;
    this.view = view;
    this.router = router;
    this.view.bindRegister(this.handleRegister.bind(this));
  }

  async handleRegister(name, email, password) {
    try {
      await this.model.register(name, email, password);
      showSuccess("Registrasi Email berhasil! Silahkan login.");
      this.view.resetForm();
      this.router.navigate("#/login");
    } catch (error) {
      showMessage(`Gagal registrasi: ${error.message}`);
      this.view.resetLoadingState();
      if (error.message) {
        if (error.message.includes("email already exists") || error.message.includes("Email is already taken")) {
          showError("Email sudah terdaftar. Silakan gunakan email lain atau login.");
        } else if (error.message.includes("Invalid email")) {
          showError("Format email tidak valid. Silakan cek kembali.");
        } else if (error.message.includes("network") || error.message.includes("fetch")) {
          showError("Gagal terhubung ke server. Periksa koneksi internet Anda.");
        } else if (error.message.includes("timeout")) {
          showError("Koneksi timeout. Silakan coba lagi dalam beberapa saat.");
        } else if (error.message.includes("400") || error.message.includes("Bad Request")) {
          showError("Data tidak valid. Silakan cek kembali isian Anda.");
        } else if (error.message.includes("500") || error.message.includes("Internal Server Error")) {
          showError("Terjadi kesalahan pada server. Silakan coba lagi nanti.");
        } else {
          showError("Gagal registrasi. Silakan coba lagi atau hubungi administrator.");
        }
      } else {
        showError("Gagal mengakses sistem registrasi. Silakan coba lagi.");
      }
    }
  }
}

export default RegisterPresenter;
