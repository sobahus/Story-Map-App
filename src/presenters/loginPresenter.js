import { showMessage, showError, showSuccess } from "../utils/helpers.js";

class LoginPresenter {
  constructor(model, view, router) {
    this.model = model;
    this.view = view;
    this.router = router;
    this.view.bindLogin(this.handleLogin.bind(this));
  }

  async handleLogin(email, password) {
    try {
      await this.model.login(email, password);
      showSuccess("Login berhasil! Selamat datang.");
      this.view.resetForm();
      this.router.checkAuthAndRedirect();
    } catch (error) {
      this.view.resetLoadingState();

      if (error.message) {
        if (error.message.includes("Invalid email")) {
          showError(
            "Email yang Anda masukkan tidak valid. Silakan cek kembali."
          );
        } else if (error.message.includes("Invalid password")) {
          showError("Password yang Anda masukkan salah. Silakan coba lagi.");
        } else if (error.message.includes("User not found")) {
          showError("Email tidak terdaftar. Silakan daftar terlebih dahulu.");
        } else if (
          error.message.includes("network") ||
          error.message.includes("fetch")
        ) {
          showError(
            "Gagal terhubung ke server. Periksa koneksi internet Anda."
          );
        } else if (error.message.includes("timeout")) {
          showError("Koneksi timeout. Silakan coba lagi dalam beberapa saat.");
        } else if (
          error.message.includes("401") ||
          error.message.includes("Unauthorized")
        ) {
          showError("Email atau password salah. Silakan cek kembali.");
        } else if (
          error.message.includes("500") ||
          error.message.includes("Internal Server Error")
        ) {
          showError("Terjadi kesalahan pada server. Silakan coba lagi nanti.");
        } else {
          showError("Gagal login. Password terlalu pendek.");
        }
      } else {
        showError("Gagal mengakses sistem login. Silakan coba lagi.");
      }
    }
  }
}

export default LoginPresenter;
