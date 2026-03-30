const SLIDE_INTERVAL = 5200;
const TRANSITION_MS = 900;

const backgroundBlur = document.getElementById("background-blur");
const mainImage = document.getElementById("main-image");
const nextImage = document.getElementById("next-image");

let images = [];
let activeIndex = 0;
let autoplayTimer = null;
let currentLayer = mainImage;
let hiddenLayer = nextImage;

function setImageSource(image, item) {
  image.src = item.src;
  image.alt = item.name;
}

function setMotionClass(image, index) {
  image.classList.remove("is-zoom-in", "is-zoom-out");
  image.classList.add(index % 2 === 0 ? "is-zoom-in" : "is-zoom-out");
}

function renderInitialImage(index) {
  activeIndex = (index + images.length) % images.length;
  const item = images[activeIndex];

  setImageSource(currentLayer, item);
  backgroundBlur.style.backgroundImage = `url("${item.src}")`;
  currentLayer.classList.add("is-active");
  setMotionClass(currentLayer, activeIndex);
}

function transitionToImage(index) {
  activeIndex = (index + images.length) % images.length;
  const item = images[activeIndex];

  setImageSource(hiddenLayer, item);
  backgroundBlur.style.backgroundImage = `url("${item.src}")`;
  hiddenLayer.classList.remove("is-active", "is-zoom-in", "is-zoom-out");
  void hiddenLayer.offsetWidth;
  setMotionClass(hiddenLayer, activeIndex);
  hiddenLayer.classList.add("is-active");
  currentLayer.classList.remove("is-active");

  window.setTimeout(() => {
    const prevLayer = currentLayer;
    currentLayer = hiddenLayer;
    hiddenLayer = prevLayer;
    hiddenLayer.classList.remove("is-zoom-in", "is-zoom-out");
  }, TRANSITION_MS);
}

function restartAutoplay() {
  window.clearInterval(autoplayTimer);
  if (images.length < 2) {
    return;
  }

  autoplayTimer = window.setInterval(() => {
    transitionToImage(activeIndex + 1);
  }, SLIDE_INTERVAL);
}

async function loadGallery() {
  const response = await fetch("./images.json");
  if (!response.ok) {
    throw new Error("Failed to load images");
  }

  images = await response.json();

  if (!images.length) {
    throw new Error("No images found");
  }

  renderInitialImage(0);
  restartAutoplay();
}

loadGallery().catch((error) => {
  console.error(error);
});
