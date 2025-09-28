import { showMessage, showWarning } from "../utils/helpers.js";

class LoginView {
  constructor() {
    this.form = document.getElementById("loginForm");
    this.emailInput = document.getElementById("emailInput");
    this.passwordInput = document.getElementById("passwordInput");
    this.submitButton = this.form.querySelector('button[type="submit"]');
  }

  bindLogin(handler) {
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = this.emailInput.value.trim();
      const password = this.passwordInput.value.trim();

      this.clearValidationMessages();

      // Validate inputs
      if (!email && !password) {
        showWarning("Email dan password harus diisi.");
        this.highlightInvalidField(this.emailInput);
        this.highlightInvalidField(this.passwordInput);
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

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showWarning("Format email tidak valid. Contoh: user@example.com");
        this.highlightInvalidField(this.emailInput);
        return;
      }

      this.setLoadingState(true);
      
      handler(email, password);
    });
  }

  clearValidationMessages() {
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
      this.submitButton.textContent = "Login";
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

export default LoginView;
