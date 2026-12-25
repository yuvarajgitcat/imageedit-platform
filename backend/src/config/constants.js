// One place for fixed values. Change here, not inside controllers.
export const TOOLS = [
  "brightness", "contrast", "levels", "exposure", "highlights", "shadows",
  "blacks", "whites", "saturation", "hue", "temperature", "histogram",
  "histogram-equalization", "grayscale", "sepia", "invert", "threshold",
  "blur", "sharpen", "noise-reduction", "edge-detection", "emboss",
  "pixelate", "vignette", "resize", "crop", "rotate", "flip", "grabcut",
  "livewire", "background-replace", "format-convert",
];

export const THEMES = ["light", "dark", "high-contrast", "colour-blind"];
export const TEXT_SPACINGS = ["normal", "relaxed", "wide"];

export const CONSENT_VERSION = "1.0";

export const LIMITS = {
  MAX_IMAGE_BYTES: 10 * 1024 * 1024, // 10 MB after decoding
  MAX_PROJECTS_PER_USER: 50,
  MAX_PRESETS_PER_USER: 50,
  MAX_HISTORY_STEPS: 200,            // oldest steps are removed after this
  MAX_JSON_FIELD_BYTES: 100 * 1024,  // editState / preset values
  MAX_HISTORY_PARAMS_BYTES: 5 * 1024,
  MAX_PAGE_SIZE: 50,
};

export const IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
