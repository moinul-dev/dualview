// DualView device library — CSS pixel sizes (portrait), DPR for reference.
(function (global) {
  const DEVICES = [
    // Phones — Apple
    { id: "iphone-16-pro-max", name: "iPhone 16 Pro Max", w: 440, h: 956, dpr: 3, type: "phone", brand: "Apple" },
    { id: "iphone-16-pro", name: "iPhone 16 Pro", w: 402, h: 874, dpr: 3, type: "phone", brand: "Apple" },
    { id: "iphone-16", name: "iPhone 16 / 15 / 14 Pro", w: 393, h: 852, dpr: 3, type: "phone", brand: "Apple" },
    { id: "iphone-14", name: "iPhone 14 / 13", w: 390, h: 844, dpr: 3, type: "phone", brand: "Apple" },
    { id: "iphone-12-mini", name: "iPhone 12 mini", w: 360, h: 780, dpr: 3, type: "phone", brand: "Apple" },
    { id: "iphone-se", name: "iPhone SE", w: 375, h: 667, dpr: 2, type: "phone", brand: "Apple" },
    // Phones — Android
    { id: "galaxy-s24-ultra", name: "Galaxy S24 Ultra", w: 412, h: 915, dpr: 3.5, type: "phone", brand: "Samsung" },
    { id: "galaxy-s24", name: "Galaxy S24 / S23", w: 360, h: 780, dpr: 3, type: "phone", brand: "Samsung" },
    { id: "galaxy-z-fold", name: "Galaxy Z Fold (cover)", w: 344, h: 882, dpr: 2.6, type: "phone", brand: "Samsung" },
    { id: "pixel-9-pro", name: "Pixel 9 Pro", w: 412, h: 924, dpr: 2.6, type: "phone", brand: "Google" },
    { id: "pixel-8", name: "Pixel 8 / 7", w: 412, h: 915, dpr: 2.6, type: "phone", brand: "Google" },
    { id: "pixel-7a", name: "Pixel 7a", w: 412, h: 892, dpr: 2.6, type: "phone", brand: "Google" },
    { id: "android-generic", name: "Android (generic)", w: 360, h: 800, dpr: 3, type: "phone", brand: "Android" },
    { id: "android-small", name: "Small Android", w: 320, h: 640, dpr: 2, type: "phone", brand: "Android" },
    // Tablets
    { id: "ipad-pro-11", name: "iPad Pro 11\"", w: 834, h: 1194, dpr: 2, type: "tablet", brand: "Apple" },
    { id: "ipad-air", name: "iPad Air / iPad 10.9\"", w: 820, h: 1180, dpr: 2, type: "tablet", brand: "Apple" },
    { id: "ipad-mini", name: "iPad mini", w: 744, h: 1133, dpr: 2, type: "tablet", brand: "Apple" },
    { id: "galaxy-tab-s9", name: "Galaxy Tab S9", w: 800, h: 1280, dpr: 2, type: "tablet", brand: "Samsung" },
    { id: "surface-pro", name: "Surface Pro", w: 912, h: 1368, dpr: 2, type: "tablet", brand: "Microsoft" },
    // Desktop / laptop (landscape sizes as-is)
    { id: "laptop-1280", name: "Laptop 1280", w: 1280, h: 800, dpr: 1, type: "desktop", brand: "Desktop" },
    { id: "laptop-1366", name: "Laptop 1366×768", w: 1366, h: 768, dpr: 1, type: "desktop", brand: "Desktop" },
    { id: "desktop-1440", name: "Desktop 1440", w: 1440, h: 900, dpr: 1, type: "desktop", brand: "Desktop" },
    { id: "desktop-1920", name: "Full HD 1920×1080", w: 1920, h: 1080, dpr: 1, type: "desktop", brand: "Desktop" },
    { id: "desktop-2560", name: "QHD 2560×1440", w: 2560, h: 1440, dpr: 1, type: "desktop", brand: "Desktop" },
  ];
  global.DV_DEVICES = DEVICES;
  global.DV_deviceById = (id) => DEVICES.find((d) => d.id === id) || DEVICES[2];
})(typeof self !== "undefined" ? self : this);
