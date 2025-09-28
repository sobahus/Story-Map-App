import "./style.css";

import "leaflet/dist/leaflet.css";

import StoryModel from "./models/StoryModel.js";
import StoryView from "./views/StoryViews.js";
import AddStoryView from "./views/addStoryViews.js";
import LoginView from "./views/loginViews.js";
import RegisterView from "./views/registerView.js";
import StoryPresenter from "./presenters/StoryPresenters.js";
import AddStoryPresenter from "./presenters/addStoryPresenters.js";
import LoginPresenter from "./presenters/loginPresenter.js";
import RegisterPresenter from "./presenters/registerPresenter.js";
import { toggleVisibility, showMessage } from "./utils/helpers.js";
import { isAuthenticated } from "./utils/authentication.js";

const VAPID_PUBLIC_KEY =
  "BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk";

// === Service Worker Registration ===
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    const maxRetries = 3;
    let retryCount = 0;
    const attemptRegistration = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          "/service-worker.js",
          { scope: "/" }
        );
        return registration;
      } catch (registrationError) {
        if (retryCount < maxRetries - 1) {
          retryCount++;
          await new Promise((resolve) => setTimeout(resolve, 2000));
          try {
            const registration = await navigator.serviceWorker.register(
              "./service-worker.js",
              { scope: "./" }
            );
            return registration;
          } catch (fallbackError) {
            return attemptRegistration();
          }
        } else {
          throw registrationError;
        }
      }
    };
    try {
      await attemptRegistration();
    } catch (finalError) {}
  });
}

// === Utility: VAPID Key Conversion ===
function urlBase64ToUint8Array(base64String) {
  try {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  } catch (error) {
    throw new Error("VAPID key tidak valid: " + error.message);
  }
}

function validateVAPIDKey(vapidKey) {
  if (!vapidKey || typeof vapidKey !== "string") {
    return false;
  }
  try {
    urlBase64ToUint8Array(vapidKey);
    return true;
  } catch (error) {
    return false;
  }
}

// === Kirim Push Subscription ke Server ===
async function sendSubscriptionToServer(subscription) {
  try {
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token");
    if (!token) {
      throw new Error(
        "Token autentikasi tidak ditemukan. Silakan login terlebih dahulu."
      );
    }
    const subscriptionData = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.toJSON().keys.p256dh,
        auth: subscription.toJSON().keys.auth,
      },
    };
    try {
      const response = await fetch(
        "https://story-api.dicoding.dev/v1/notifications/subscribe",
        {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(subscriptionData),
        }
      );
      if (!response.ok) {
        let errorText = "";
        try {
          errorText = await response.text();
        } catch (textError) {
          errorText = "Tidak dapat membaca response body";
        }
        if (response.status === 401) {
          throw new Error(
            "Token autentikasi tidak valid. Silakan login ulang."
          );
        } else if (response.status === 400) {
          throw new Error("Data subscription tidak valid");
        } else if (response.status === 500) {
          throw new Error("Terjadi kesalahan pada server");
        } else {
          throw new Error(
            `Gagal mengirim subscription: ${response.status} ${response.statusText}`
          );
        }
      }
      const result = await response.json();
      return result;
    } catch (corsError) {
      // Fallback: try without CORS mode
      const response = await fetch(
        "https://story-api.dicoding.dev/v1/notifications/subscribe",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(subscriptionData),
        }
      );
      if (!response.ok) {
        let errorText = "";
        try {
          errorText = await response.text();
        } catch (textError) {
          errorText = "Tidak dapat membaca response body";
        }
        if (response.status === 401) {
          throw new Error(
            "Token autentikasi tidak valid. Silakan login ulang."
          );
        } else if (response.status === 400) {
          throw new Error("Data subscription tidak valid");
        } else if (response.status === 500) {
          throw new Error("Terjadi kesalahan pada server");
        } else {
          throw new Error(
            `Gagal mengirim subscription: ${response.status} ${response.statusText}`
          );
        }
      }
      const result = await response.json();
      return result;
    }
  } catch (error) {
    if (error.name === "TypeError" && error.message.includes("NetworkError")) {
      throw new Error(
        "Gagal terhubung ke server. Coba browser lain atau periksa koneksi internet."
      );
    }
    throw error;
  }
}

// === Cek Status Service Worker & Push ===
async function checkServiceWorkerStatus() {
  try {
    if (!("serviceWorker" in navigator)) {
      return { supported: false, error: "Service Worker tidak didukung" };
    }
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      return {
        supported: true,
        registered: false,
        error: "Service Worker tidak ter-register",
      };
    }
    if (!registration.pushManager) {
      return {
        supported: true,
        registered: true,
        pushSupported: false,
        error: "Push Manager tidak didukung",
      };
    }
    return {
      supported: true,
      registered: true,
      pushSupported: true,
      registration: registration,
    };
  } catch (error) {
    return { supported: true, error: error.message };
  }
}

async function checkPushServiceStatus() {
  const status = {
    serviceWorker: false,
    pushManager: false,
    notification: false,
    vapidKey: false,
    browser: detectBrowser(),
  };
  try {
    if ("serviceWorker" in navigator) {
      status.serviceWorker = true;
    }
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && registration.pushManager) {
        status.pushManager = true;
      }
    }
    if ("Notification" in window) {
      status.notification = true;
    }
    if (validateVAPIDKey(VAPID_PUBLIC_KEY)) {
      status.vapidKey = true;
    }
    return status;
  } catch (error) {
    return status;
  }
}

// === Deteksi Browser ===
function detectBrowser() {
  const userAgent = navigator.userAgent;
  if (userAgent.includes("Firefox")) {
    return "firefox";
  } else if (userAgent.includes("Chrome")) {
    return "chrome";
  } else if (userAgent.includes("Safari")) {
    return "safari";
  } else if (userAgent.includes("Edge")) {
    return "edge";
  } else {
    return "unknown";
  }
}

// === Push Notification: Subscribe ===
async function subscribePush() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Service Worker tidak didukung di browser ini");
  }
  try {
    const status = await checkPushServiceStatus();
    if (!status.serviceWorker) {
      throw new Error("Service Worker tidak didukung");
    }
    if (!status.pushManager) {
      throw new Error("Push Manager tidak didukung");
    }
    if (!status.notification) {
      throw new Error("Notification API tidak didukung");
    }
    if (!status.vapidKey) {
      throw new Error("VAPID key tidak valid");
    }
    if (!validateVAPIDKey(VAPID_PUBLIC_KEY)) {
      throw new Error("VAPID key tidak valid");
    }
    const reg = await navigator.serviceWorker.ready;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      return sub;
    }
    if (!reg.pushManager) {
      throw new Error("Push Manager tidak didukung");
    }
    const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
    if (Notification.permission !== "granted") {
      throw new Error("Izin notifikasi belum diberikan");
    }
    let retryCount = 0;
    const maxRetries = 3;
    while (retryCount < maxRetries) {
      try {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey,
        });
        break;
      } catch (subscribeError) {
        retryCount++;
        if (retryCount >= maxRetries) {
          throw subscribeError;
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
    await sendSubscriptionToServer(sub);
    return sub;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Push service tidak tersedia. Coba browser lain atau periksa koneksi internet."
      );
    } else if (error.name === "NotAllowedError") {
      throw new Error("Izin notifikasi ditolak");
    } else if (error.name === "NotSupportedError") {
      throw new Error("Push notification tidak didukung di browser ini");
    } else if (error.name === "InvalidStateError") {
      throw new Error("Service Worker dalam keadaan tidak valid");
    } else if (error.name === "NetworkError") {
      throw new Error("Gagal terhubung ke push service");
    } else if (error.message.includes("VAPID")) {
      throw new Error("Konfigurasi push notification tidak valid");
    } else if (error.message.includes("permission")) {
      throw new Error("Izin notifikasi belum diberikan");
    } else {
      throw new Error(`Gagal mendaftar push notification: ${error.message}`);
    }
  }
}

// === Push Notification: Unsubscribe ===
async function unsubscribePush() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const token =
        localStorage.getItem("authToken") || localStorage.getItem("token");
      if (!token) {
        throw new Error("Token autentikasi tidak ditemukan");
      }
      await sub.unsubscribe();
      const response = await fetch(
        "https://story-api.dicoding.dev/v1/notifications/subscribe",
        {
          method: "DELETE",
          mode: "cors",
          credentials: "omit",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            endpoint: sub.endpoint,
          }),
        }
      );
      if (!response.ok) {
        // Gagal unsubscribe di server, tapi local sudah sukses
      } else {
        const result = await response.json();
      }
    }
  } catch (error) {
    throw error;
  }
}

// === Cek Status Push Notification ===
async function isPushSubscribed() {
  if (!("serviceWorker" in navigator)) return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  return !!sub;
}

// === Update UI Button Push Notification ===
function updatePushButtonUI(isSubscribed) {
  const btn = document.getElementById("pushSubButton");
  if (!btn) return;
  const span = btn.querySelector("span");
  if (isSubscribed) {
    btn.classList.add("active");
    btn.classList.remove("inactive");
    btn.setAttribute("aria-label", "Nonaktifkan Notifikasi");
    if (span) span.textContent = "Nonaktifkan Notifikasi";
  } else {
    btn.classList.remove("active");
    btn.classList.add("inactive");
    btn.setAttribute("aria-label", "Aktifkan Notifikasi");
    if (span) span.textContent = "Aktifkan Notifikasi";
  }
}

// === Kelas Utama: App ===
class App {
  constructor() {
    try {
      this.storyModel = new StoryModel();
      this.storyView = new StoryView();
      this.addStoryView = new AddStoryView();
      this.loginView = new LoginView();
      this.registerView = new RegisterView();
      this.storyPresenter = new StoryPresenter(this.storyModel, this.storyView);
      this.addStoryPresenter = new AddStoryPresenter(
        this.storyModel,
        this.addStoryView,
        this
      );
      this.loginPresenter = new LoginPresenter(
        this.storyModel,
        this.loginView,
        this
      );
      this.registerPresenter = new RegisterPresenter(
        this.storyModel,
        this.registerView,
        this
      );
      this.storyView.setPresenter(this.storyPresenter);
      this.pages = {
        loginPage: document.getElementById("loginPage"),
        registerPage: document.getElementById("registerPage"),
        storyListPage: document.getElementById("storyListPage"),
        addStoryPage: document.getElementById("addStoryPage"),
        offlinePage: document.getElementById("offlinePage"),
        notFoundPage: document.getElementById("notFoundPage"),
      };
      this.loginNavLink = document.getElementById("loginNavLink");
      this.registerNavLink = document.getElementById("registerNavLink");
      this.logoutNavLink = document.getElementById("logoutNavLink");
      this.logoutButton = document.getElementById("logoutButton");
      this.storiesNavLink = document.getElementById("storiesNavLink");
      this.addStoryNavLink = document.getElementById("addStoryNavLink");
      this.pushSubButton = document.getElementById("pushSubButton");
      this.pushSubNavLink = document.getElementById("pushSubNavLink");
      this.storyList = document.getElementById("storyList");
      this.offlineList = document.getElementById("offlineList");
      this.offlineNavLink = document.getElementById("offlineNavLink");
      this.clearOfflineBtn = document.getElementById("clearOfflineBtn");
      this._setupEventListeners();
      this._setupRouting();
      this.checkAuthAndRedirect();
    } catch (error) {}
  }
  _setupEventListeners() {
    if (this.logoutButton) {
      this.logoutButton.addEventListener("click", () => {
        this.storyModel.logout();
        showMessage("Anda telah berhasil logout.");
        this.checkAuthAndRedirect();
      });
    }
    if (this.pushSubButton) {
      this.pushSubButton.addEventListener("click", async () => {
        let permission = Notification.permission;
        if (permission !== "granted") {
          permission = await Notification.requestPermission();
        }
        if (permission !== "granted") {
          showMessage(
            "Anda harus mengizinkan notifikasi untuk mengaktifkan fitur ini.",
            "warning"
          );
          return;
        }
        this.pushSubButton.disabled = true;
        try {
          const isSubscribed = await isPushSubscribed();
          if (isSubscribed) {
            await unsubscribePush();
            showMessage("Notifikasi dinonaktifkan", "success");
          } else {
            await subscribePush();
            showMessage("Notifikasi diaktifkan!", "success");
          }
        } catch (e) {
          if (e && e.message && e.message.includes("already")) {
            showMessage("Notifikasi sudah aktif.", "warning");
          } else if (e && e.message && e.message.includes("not found")) {
            showMessage("Notifikasi sudah tidak aktif.", "warning");
          } else {
            showMessage(
              "Gagal mengubah status notifikasi: " +
                (e && e.message ? e.message : ""),
              "error"
            );
          }
        }
        this.pushSubButton.disabled = false;
        updatePushButtonUI(await isPushSubscribed());
      });
    }
    if (this.clearOfflineBtn) {
      this.clearOfflineBtn.addEventListener("click", async () => {
        await this.storyPresenter.clearOfflineStories();
        this.renderOffline();
      });
    }
  }
  _setupRouting() {
    window.addEventListener("hashchange", () => this._handleRouting());
    this._handleRouting();
  }
  async checkAuthAndRedirect() {
    const loggedIn = isAuthenticated();
    const currentHash = window.location.hash;
    toggleVisibility(this.loginNavLink, !loggedIn);
    toggleVisibility(this.registerNavLink, !loggedIn);
    toggleVisibility(this.logoutNavLink, loggedIn);
    toggleVisibility(this.storiesNavLink, loggedIn);
    toggleVisibility(this.addStoryNavLink, loggedIn);
    toggleVisibility(this.pushSubNavLink, loggedIn);
    toggleVisibility(this.offlineNavLink, loggedIn);
    if (loggedIn) {
      if (
        currentHash === "#/login" ||
        currentHash === "#/register" ||
        currentHash === ""
      ) {
        this.navigate("#/stories");
      } else {
        this._handleRouting();
      }
    } else {
      if (currentHash !== "#/login" && currentHash !== "#/register") {
        this.navigate("#/login");
      } else {
        this._handleRouting();
      }
    }
    if (this.pushSubButton) {
      updatePushButtonUI(await isPushSubscribed());
    }
  }
  _handleRouting() {
    if (!document.startViewTransition) {
      this._renderPage(window.location.hash);
      return;
    }
    document.startViewTransition(() => {
      this._renderPage(window.location.hash);
    });
  }
  async _renderPage(hash) {
    let pageToShow = "";
    if (hash === "#/login") {
      pageToShow = "loginPage";
      this.loginView.resetForm();
    } else if (hash === "#/register") {
      pageToShow = "registerPage";
      this.registerView.resetForm();
    } else if (isAuthenticated()) {
      if (hash === "#/add") {
        pageToShow = "addStoryPage";
        this.addStoryView.resetForm();
        await this.addStoryView.showMap();
      } else if (hash === "#/stories" || hash === "" || hash === "#/") {
        pageToShow = "storyListPage";
        this.storyPresenter.loadStories();
      } else if (hash === "#/offline") {
        pageToShow = "offlinePage";
        await this.renderOffline();
      } else {
        pageToShow = "notFoundPage";
      }
    } else {
      pageToShow = "notFoundPage";
    }
    Object.keys(this.pages).forEach((pageId) => {
      const pageElement = this.pages[pageId];
      if (pageId === pageToShow) {
        toggleVisibility(pageElement, true);
        pageElement.classList.add("active");
      } else {
        toggleVisibility(pageElement, false);
        pageElement.classList.remove("active");
      }
    });
  }
  async renderOffline() {
    const cached = await this.storyPresenter.getOfflineStories();
    this.offlineList.innerHTML =
      cached.length === 0 ? "<p>Tidak ada story offline.</p>" : "";
    for (const story of cached) {
      const div = document.createElement("div");
      div.className = "story-item";
      const description = story.description || "Tidak ada deskripsi";
      const isLongDescription = description.length > 150;
      const shortDescription = isLongDescription
        ? description.substring(0, 150) + "..."
        : description;
      div.innerHTML = `
        <img src="${story.photoUrl}" alt="${story.name}" />
        <div class="content offline-content">
          <h3>${story.name}</h3>
          <div class="description-container">
            <p class="description-text">
              <span class="description-short" ${
                isLongDescription ? "" : 'style="display: block;"'
              }>${shortDescription}</span>
              ${
                isLongDescription
                  ? `<span class="description-full" style="display: none;">${description}</span>`
                  : ""
              }
            </p>
            ${
              isLongDescription
                ? `
              <button class="read-more-btn" onclick="toggleDescription(this)" data-story-id="${story.id}">
                <i class="fas fa-chevron-down"></i> Baca Selengkapnya
              </button>
            `
                : ""
            }
          </div>
          ${
            story.lat && story.lon
              ? `<p class="location"><i class="fas fa-map-marker-alt"></i> Lat: ${story.lat.toFixed(
                  4
                )}, Lon: ${story.lon.toFixed(4)}</p>`
              : '<p class="location">Lokasi tidak tersedia</p>'
          }
          <p class="date">${
            story.createdAt
              ? new Date(story.createdAt).toLocaleDateString("id-ID")
              : ""
          }</p>
          <div class="button-container offline-buttons">
            <button class="delete-offline-btn" onclick="window.deleteStoryFromOffline('${
              story.id
            }')">
              <i class="fas fa-trash"></i> Hapus
            </button>
          </div>
        </div>
      `;
      this.offlineList.appendChild(div);
    }
  }
  navigate(hash) {
    window.location.hash = hash;
  }
}

// === Inisialisasi Aplikasi & Global Function ===
document.addEventListener("DOMContentLoaded", () => {
  try {
    const app = new App();
    window.toggleDescription = function (button) {
      const descriptionContainer = button.closest(".description-container");
      const shortText =
        descriptionContainer.querySelector(".description-short");
      const fullText = descriptionContainer.querySelector(".description-full");
      if (!shortText || !fullText) {
        return;
      }
      if (fullText.style.display === "none" || !fullText.style.display) {
        shortText.style.opacity = "0";
        shortText.style.transform = "translateY(-10px)";
        setTimeout(() => {
          shortText.style.display = "none";
          fullText.style.display = "block";
          fullText.style.opacity = "0";
          fullText.style.transform = "translateY(10px)";
          fullText.offsetHeight;
          fullText.style.opacity = "1";
          fullText.style.transform = "translateY(0)";
        }, 150);
        button.innerHTML = '<i class="fas fa-chevron-up"></i> Baca Sedikit';
        button.classList.add("expanded");
        setTimeout(() => {
          button.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 300);
      } else {
        fullText.style.opacity = "0";
        fullText.style.transform = "translateY(10px)";
        setTimeout(() => {
          fullText.style.display = "none";
          shortText.style.display = "block";
          shortText.style.opacity = "0";
          shortText.style.transform = "translateY(-10px)";
          shortText.offsetHeight;
          shortText.style.opacity = "1";
          shortText.style.transform = "translateY(0)";
        }, 150);
        button.innerHTML =
          '<i class="fas fa-chevron-down"></i> Baca Selengkapnya';
        button.classList.remove("expanded");
      }
    };
    window.saveStoryForOffline = async function (storyId) {
      try {
        const stories = await app.storyModel.getStories();
        const story = stories.find((s) => s.id === storyId);
        if (story) {
          await app.storyPresenter.saveStoryForOffline(story);
          const saveBtn = document.querySelector(
            `[data-story-id="${storyId}"]`
          );
          if (saveBtn) {
            saveBtn.innerHTML = '<i class="fas fa-bookmark"></i> Tersimpan';
            saveBtn.classList.add("saved");
            saveBtn.disabled = true;
          }
        } else {
          showMessage("Story tidak ditemukan.", "error");
        }
      } catch (error) {
        showMessage("Gagal menyimpan cerita untuk offline.", "error");
      }
    };
    window.deleteStoryFromOffline = async function (storyId) {
      try {
        await app.storyPresenter.deleteOfflineStory(storyId);
        app.renderOffline();
      } catch (error) {
        showMessage("Gagal menghapus cerita dari offline.", "error");
      }
    };
    const notfoundBtn = document.querySelector(".notfound-btn");
    if (notfoundBtn) {
      notfoundBtn.addEventListener("click", function (e) {
        e.preventDefault();
        window.location.hash = "#/stories";
      });
    }
    const menuToggle = document.getElementById("menuToggle");
    const navMenu = document.querySelector("nav ul");
    if (menuToggle && navMenu) {
      menuToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        menuToggle.classList.toggle("active");
        navMenu.classList.toggle("open");
      });
      navMenu.querySelectorAll("a, button").forEach((item) => {
        item.addEventListener("click", () => {
          if (window.innerWidth <= 900) {
            navMenu.classList.remove("open");
            menuToggle.classList.remove("active");
          }
        });
      });
      document.addEventListener("click", (e) => {
        if (window.innerWidth > 900) return;
        if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
          navMenu.classList.remove("open");
          menuToggle.classList.remove("active");
        }
      });
    }
  } catch (error) {}
});
