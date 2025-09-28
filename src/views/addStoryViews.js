import { initMap, addMarker, destroyMap } from "../utils/mapUtils.js";
import { toggleVisibility, showMessage } from "../utils/helpers.js";

class AddStoryView {
  constructor() {
    this.form = document.getElementById("addStoryForm");
    this.descriptionInput = document.getElementById("descriptionInput");
    this.photoInput = document.getElementById("photoInput");
    this.latitudeInput = document.getElementById("latitudeInput");
    this.longitudeInput = document.getElementById("longitudeInput");
    this.cameraStreamElement = document.getElementById("cameraStream");
    this.photoCanvasElement = document.getElementById("photoCanvas");
    this.takePhotoBtn = document.getElementById("takePhotoBtn");
    this.previewPhotoElement = document.getElementById("previewPhoto");
    this.addStoryMapElement = document.getElementById("addStoryMap");

    this.cameraStream = null;
    this.map = null;
    this.marker = null;

    this._setupEventListeners();
  }

  async _setupEventListeners() {
    // Add camera button functionality
    const cameraButton = document.createElement("button");
    cameraButton.type = "button";
    cameraButton.textContent = "Aktifkan Kamera";
    cameraButton.className = "camera-btn";
    cameraButton.addEventListener("click", () => this._startCameraStream());

    // Insert camera button after photo input
    this.photoInput.parentNode.insertBefore(
      cameraButton,
      this.photoInput.nextSibling
    );

    this.photoInput.addEventListener("change", async (event) => {
      const file = event.target.files[0];
      if (file && file.type.startsWith("image/")) {
        // Check file size (5MB limit)
        if (file.size > 5 * 1024 * 1024) {
          this._showSizeError();
          this.photoInput.value = "";
          return;
        }

        this.previewPhotoElement.src = URL.createObjectURL(file);
        toggleVisibility(this.previewPhotoElement, true);
        toggleVisibility(this.cameraStreamElement, false);
        toggleVisibility(this.photoCanvasElement, false);
        toggleVisibility(this.takePhotoBtn, false);
        this._stopCameraStream();
      }
    });

    this.takePhotoBtn.addEventListener("click", () => this._capturePhoto());
  }

  _startCameraStream() {
    this._stopCameraStream();

    // Check if camera is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showMessage("Kamera tidak didukung di browser ini.");
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      .then((stream) => {
        this.cameraStream = stream;
        this.cameraStreamElement.srcObject = stream;
        toggleVisibility(this.cameraStreamElement, true);
        toggleVisibility(this.takePhotoBtn, true);
        toggleVisibility(this.previewPhotoElement, false);
        toggleVisibility(this.photoCanvasElement, false);

        // Wait for video to be ready
        this.cameraStreamElement.onloadedmetadata = () => {
          this.cameraStreamElement.play();
          showMessage(
            "Kamera siap digunakan. Klik 'Ambil Foto' untuk mengambil gambar."
          );
        };
      })
      .catch((error) => {
        showMessage(`Gagal mengakses kamera: ${error.message}`);
        if (error.name === "NotAllowedError") {
          showMessage(
            "Akses kamera ditolak. Silakan izinkan akses kamera di browser Anda."
          );
        } else if (error.name === "NotFoundError") {
          showMessage("Tidak ada kamera yang ditemukan di perangkat ini.");
        } else {
          showMessage(
            "Tidak dapat mengakses kamera. Pastikan browser Anda mengizinkan akses kamera."
          );
        }
        toggleVisibility(this.cameraStreamElement, false);
        toggleVisibility(this.takePhotoBtn, false);
      });
  }

  _stopCameraStream() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach((track) => track.stop());
      this.cameraStreamElement.srcObject = null;
      this.cameraStream = null;
    }
  }

  _capturePhoto() {
    if (
      !this.cameraStreamElement.videoWidth ||
      !this.cameraStreamElement.videoHeight
    ) {
      showMessage("Kamera belum siap atau tidak ada stream video.");
      return;
    }

    try {
      const context = this.photoCanvasElement.getContext("2d");
      this.photoCanvasElement.width = this.cameraStreamElement.videoWidth;
      this.photoCanvasElement.height = this.cameraStreamElement.videoHeight;

      // Draw the video frame to canvas
      context.drawImage(
        this.cameraStreamElement,
        0,
        0,
        this.photoCanvasElement.width,
        this.photoCanvasElement.height
      );

      // Convert canvas to blob
      this.photoCanvasElement.toBlob(
        (blob) => {
          if (blob) {
            if (blob.size > 5 * 1024 * 1024) {
              this._showSizeError();
              return;
            }

            const file = new File([blob], "captured_photo.png", {
              type: "image/png",
            });

            // Create a new FileList-like object
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            this.photoInput.files = dataTransfer.files;

            // Show preview
            this.previewPhotoElement.src = URL.createObjectURL(file);
            toggleVisibility(this.previewPhotoElement, true);
            toggleVisibility(this.cameraStreamElement, false);
            toggleVisibility(this.photoCanvasElement, false);
            toggleVisibility(this.takePhotoBtn, false);

            // Stop camera stream
            this._stopCameraStream();

            showMessage("Foto berhasil diambil!");
          } else {
            showMessage("Gagal mengkonversi foto dari canvas.");
          }
        },
        "image/png",
        0.8
      );
    } catch (error) {
      showMessage(`Gagal mengambil foto: ${error.message}`);
    }
  }

  _showSizeError() {
    const messageDiv = document.createElement("div");
    messageDiv.className = "message danger";
    messageDiv.style.backgroundColor = "#ffeb3b";
    messageDiv.style.color = "#333";
    messageDiv.style.border = "2px solid #f57f17";
    messageDiv.textContent =
      "Ukuran file terlalu besar! Maksimal 5MB. Silakan pilih gambar yang lebih kecil.";

    // Remove existing messages
    const existingMessages = document.querySelectorAll(".message");
    existingMessages.forEach((msg) => msg.remove());

    // Add new message
    document.body.appendChild(messageDiv);

    // Auto remove after 5 seconds
    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.parentNode.removeChild(messageDiv);
      }
    }, 5000);
  }

  getFormData() {
    const photoFile = this.photoInput.files[0];
    if (!photoFile) {
      showMessage("Silakan pilih atau ambil foto.");
      return null;
    }

    // Check file size (5MB limit)
    if (photoFile.size > 5 * 1024 * 1024) {
      this._showSizeError();
      return null;
    }

    if (!this.descriptionInput.value.trim()) {
      showMessage("Deskripsi tidak boleh kosong.");
      return null;
    }
    if (!this.latitudeInput.value || !this.longitudeInput.value) {
      showMessage("Silakan pilih lokasi di peta.");
      return null;
    }

    return {
      description: this.descriptionInput.value,
      photo: photoFile,
      lat: parseFloat(this.latitudeInput.value),
      lon: parseFloat(this.longitudeInput.value),
    };
  }

  bindAddStory(handler) {
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = this.getFormData();
      if (formData) {
        handler(formData);
      }
    });
  }

  resetForm() {
    this.form.reset();
    this.latitudeInput.value = "";
    this.longitudeInput.value = "";
    toggleVisibility(this.previewPhotoElement, false);
    toggleVisibility(this.cameraStreamElement, false);
    toggleVisibility(this.photoCanvasElement, false);
    toggleVisibility(this.takePhotoBtn, false);
    this.previewPhotoElement.src = "";
    if (this.marker) {
      this.map.removeLayer(this.marker);
      this.marker = null;
    }
    this._stopCameraStream();
  }

  async showMap() {
    try {
      if (this.map) {
        this.map = null;
        this.marker = null;
      }

      destroyMap("addStoryMap");

      if (this.addStoryMapElement) {
        this.map = await initMap("addStoryMap", -6.2088, 106.8456, 10);
        this.map.on("click", (e) => {
          const { lat, lng } = e.latlng;
          this.latitudeInput.value = lat.toFixed(6);
          this.longitudeInput.value = lng.toFixed(6);
          if (this.marker) {
            this.map.removeLayer(this.marker);
          }
          this.marker = addMarker(
            this.map,
            lat,
            lng,
            `Lat: ${lat.toFixed(6)}, Lon: ${lng.toFixed(6)}`
          );
        });
      }
    } catch (err) {}
  }
}

export default AddStoryView;
