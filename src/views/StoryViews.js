import {
  initMap,
  addMarker,
  destroyMap,
  clearMapMarkers,
} from "../utils/mapUtils.js";
import { toggleVisibility } from "../utils/helpers.js";

class StoryView {
  constructor() {
    this.storyListElement = document.getElementById("storyList");
    this.mapContainerElement = document.getElementById("mapContainer");
    this.map = null;
    this.presenter = null;

    this.storiesLink = document.getElementById("storiesLink");
    this.addStoryLink = document.getElementById("addStoryLink");
  }

  setPresenter(presenter) {
    this.presenter = presenter;
  }

  async renderStories(stories) {
    this.storyListElement.innerHTML = "";

    if (!stories || stories.length === 0) {
      this.storyListElement.innerHTML =
        "<p>Belum ada cerita yang tersedia.</p>";
      toggleVisibility(this.mapContainerElement, false);
      return;
    }

    // First render all stories
    for (const story of stories) {
      const storyItem = document.createElement("div");
      storyItem.classList.add("story-item");

      const description = story.description || "Tidak ada deskripsi";
      const isLongDescription = description.length > 150;
      const shortDescription = isLongDescription
        ? description.substring(0, 150) + "..."
        : description;

      const storyContent = `
        <img src="${story.photoUrl}" alt="Foto cerita ${
        story.name
      }" loading="lazy">
        <div class="content">
          <h3>${story.name || "Anonim"}</h3>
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
          <div class="button-container">
            <button class="save-offline-btn" data-story-id="${
              story.id
            }" onclick="window.saveStoryForOffline('${story.id}')">
              <i class="fas fa-bookmark"></i> Simpan
            </button>
          </div>
        </div>
      `;
      storyItem.innerHTML = storyContent;
      this.storyListElement.appendChild(storyItem);
    }

    // Then try to initialize or update map
    try {
      toggleVisibility(this.mapContainerElement, true);
      if (!this.mapContainerElement) {
        return;
      }
      this.map = await initMap("mapContainer");
      clearMapMarkers(this.map);

      // Find first story with coordinates for map center
      const firstStoryWithCoords = stories.find(
        (story) => story.lat && story.lon
      );

      if (firstStoryWithCoords) {
        this.map.setView(
          [firstStoryWithCoords.lat, firstStoryWithCoords.lon],
          13
        );
      }

      // Add markers for stories with coordinates
      let markerCount = 0;
      for (const story of stories) {
        if (story.lat && story.lon) {
          const popupContent = `
            <div class="map-popup">
              <h4>${story.name || "Anonim"}</h4>
              <p>${
                story.description
                  ? story.description.substring(0, 50) +
                    (story.description.length > 50 ? "..." : "")
                  : "Tidak ada deskripsi"
              }</p>
              <img src="${
                story.photoUrl
              }" alt="Foto cerita" style="width: 100px; height: 100px; object-fit: cover;">
            </div>
          `;
          const marker = addMarker(
            this.map,
            story.lat,
            story.lon,
            popupContent
          );
          if (marker) {
            markerCount++;
          }
        }
      }
    } catch (error) {
      toggleVisibility(this.mapContainerElement, false);
    }
  }
}

export default StoryView;
