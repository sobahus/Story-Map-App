import { showMessage, showWarning } from "../utils/helpers.js";

class RegisterView {
  constructor() {
    this.form = document.getElementById("registerForm");
    this.nameInput = document.getElementById("registerNameInput");
    this.emailInput = document.getElementById("registerEmailInput");
    this.passwordInput = document.getElementById("registerPasswordInput");
    this.submitButton = this.form.querySelector('button[type="submit"]');
  }

  bindRegister(handler) {
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = this.nameInput.value.trim();
      const email = this.emailInput.value.trim();
      const password = this.passwordInput.value;

      this.clearValidationMessages();

      if (!name && !email && !password) {
        showWarning("Nama, email, dan password harus diisi.");
        this.highlightInvalidField(this.nameInput);
        this.highlightInvalidField(this.emailInput);
        this.highlightInvalidField(this.passwordInput);
        return;
      }
      if (!name) {
        showWarning("Nama harus diisi.");
        this.highlightInvalidField(this.nameInput);
        return;
      }
      if (!email) {
        showWarning("Email harus diisi.");
        this.highlightInvalidField(this.emailInput);
        return;
      }
      if (!password) {
        showWarning("Password harus diisi.");
        this.highlightInvalidField(this.passwordInput);
        return;
      }
      // Validasi email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showWarning("Format email tidak valid. Contoh: user@example.com");
        this.highlightInvalidField(this.emailInput);
        return;
      }
      if (password.length < 8) {
        showWarning("Password harus minimal 8 karakter.");
        this.highlightInvalidField(this.passwordInput);
        return;
      }
      this.setLoadingState(true);
      handler(name, email, password);
    });
  }

  clearValidationMessages() {
    this.nameInput.classList.remove('error');
    this.emailInput.classList.remove('error');
    this.passwordInput.classList.remove('error');
  }

  highlightInvalidField(field) {
    field.classList.add('error');
    field.focus();
  }

  setLoadingState(isLoading) {
    if (isLoading) {
      this.submitButton.disabled = true;
      this.submitButton.textContent = "Memproses...";
    } else {
      this.submitButton.disabled = false;
      this.submitButton.textContent = "Daftar";
    }
  }

  resetForm() {
    this.form.reset();
    this.clearValidationMessages();
    this.setLoadingState(false);
  }

  resetLoadingState() {
    this.setLoadingState(false);
  }
}

export default RegisterView;
