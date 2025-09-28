export const toggleVisibility = (element, show) => {
  if (element) {
    if (show) {
      element.classList.remove("hidden");
    } else {
      element.classList.add("hidden");
    }
  }
};

export const showMessage = (message, type = "success") => {
  // Remove existing notifications
  const existingNotifications = document.querySelectorAll('.notification');
  existingNotifications.forEach(notification => notification.remove());

  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <span class="notification-message">${message}</span>
      <button class="notification-close" aria-label="Tutup notifikasi">×</button>
    </div>
  `;

  // Add styles
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 1000;
    padding: 12px 24px;
    border-radius: 6px;
    color: #ffffff;
    font-weight: 500;
    font-size: 0.9rem;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    max-width: 400px;
    animation: slideIn 0.3s ease-out;
  `;

  // Set background color based on type
  if (type === "error") {
    notification.style.backgroundColor = "#dc3545";
  } else if (type === "warning") {
    notification.style.backgroundColor = "#ffc107";
    notification.style.color = "#212529";
  } else {
    notification.style.backgroundColor = "#28a745";
  }

  // Add close button functionality
  const closeButton = notification.querySelector('.notification-close');
  closeButton.style.cssText = `
    background: none;
    border: none;
    color: inherit;
    font-size: 18px;
    cursor: pointer;
    margin-left: 12px;
    padding: 0;
    line-height: 1;
  `;
  
  closeButton.addEventListener('click', () => {
    notification.remove();
  });
  document.body.appendChild(notification);
  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 5000);
};

export const showError = (message) => {
  showMessage(message, "error");
};

export const showSuccess = (message) => {
  showMessage(message, "success");
};

export const showWarning = (message) => {
  showMessage(message, "warning");
};
