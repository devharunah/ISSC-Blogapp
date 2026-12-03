import "@testing-library/jest-dom/vitest"

// jsdom has no object URLs; the image picker uses them for local previews.
URL.createObjectURL ??= () => "blob:preview"
URL.revokeObjectURL ??= () => {}
