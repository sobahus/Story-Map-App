import { showMessage } from "./helpers.js";
import { getAuthToken } from "./authentication.js";

const BASE_URL = "https://story-api.dicoding.dev/v1";

const getAuthHeaders = () => {
  const token = getAuthToken();
  if (token) {
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }
  return {
    "Content-Type": "application/json",
  };
};

export const registerUser = async (name, email, password) => {
  try {
    const response = await fetch(`${BASE_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await response.json();
    if (data.error) {
      throw new Error(data.message);
    }
    return data;
  } catch (error) {
    showMessage(`Gagal registrasi: ${error.message}`);
    throw error;
  }
};

export const loginUser = async (email, password) => {
  try {
    const response = await fetch(`${BASE_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (data.error) {
      throw new Error(data.message);
    }
    return data;
  } catch (error) {
    showMessage(`Gagal login: ${error.message}`);
    throw error;
  }
};

export const fetchStories = async () => {
  try {
    const response = await fetch(`${BASE_URL}/stories`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      let errorMessage = `Gagal mengambil cerita: Status HTTP ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData && errorData.message) {
          errorMessage = `Gagal mengambil cerita: ${errorData.message} (Status: ${response.status})`;
        }
      } catch (jsonError) {
        console.warn("Could not parse error response body as JSON:", jsonError);
      }

      if (response.status === 401) {
        showMessage(
          "Sesi Anda telah berakhir atau Anda belum login. Silakan login kembali."
        );
        throw new Error("Unauthorized");
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(
        data.message || "Terjadi kesalahan yang tidak diketahui dari API."
      );
    }

    if (!data.listStory) {
      console.warn(
        "fetchStories: 'listStory' is missing from response data. Returning empty array."
      );
      return [];
    }

    return data.listStory;
  } catch (error) {
    if (error.message === "Unauthorized") {
      throw error;
    }
    showMessage(
      `Gagal mengambil cerita: ${
        error.message || "Terjadi kesalahan jaringan."
      }`
    );
    return [];
  }
};

export const addStory = async (description, photo, lat, lon) => {
  try {
    const formData = new FormData();
    formData.append("description", description);
    formData.append("photo", photo);
    if (lat !== undefined && lon !== undefined && !isNaN(lat) && !isNaN(lon)) {
      formData.append("lat", lat);
      formData.append("lon", lon);
    }

    const response = await fetch(`${BASE_URL}/stories`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
      body: formData,
    });
    const data = await response.json();
    if (data.error) {
      if (response.status === 401) {
        showMessage(
          "Sesi Anda telah berakhir atau Anda belum login. Silakan login kembali."
        );
        throw new Error("Unauthorized");
      }
      
      // Handle payload size error specifically
      if (data.message && data.message.includes("Payload content length greater than maximum allowed")) {
        throw new Error("Ukuran file terlalu besar! Maksimal 1MB. Silakan pilih gambar yang lebih kecil.");
      }
      
      throw new Error(data.message);
    }
    return data;
  } catch (error) {
    if (error.message !== "Unauthorized") {
      showMessage(`Gagal menambahkan cerita: ${error.message}`);
    }
    throw error;
  }
};
