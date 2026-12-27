# AI Digital Stethoscope: Interactive 3D Lab

## Run
1. Unzip and open the `project` folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

An internet connection is needed: Three.js 0.160.0 and GSAP 3.12.5 load from the free jsDelivr CDN.

## Controls
- Drag to rotate, scroll or pinch to zoom, right-drag (or the Pan button) to pan.
- Tap a part for its information; then use Focus, Isolate, Hide, Move, Rotate or Restore.
- Assemble returns every part to its stored position and shows all parts.

## Files
- `js/components.js` geometry of every part and wire
- `js/componentRegistry.js` original transforms, visibility, highlight
- `js/scene.js`, `explodedView.js`, `inspection.js`, `animations.js`, `interactions.js`, `information.js`, `main.js`
- `assets/` is empty: all parts are built from code, so no model or texture files are used.

## Testing status
Button logic, show/hide, inspection, and exact restore after assembly were tested in a headless browser with a **stand-in** for Three.js and GSAP.
The real 3D rendering, shapes, camera feel and gizmo dragging have **not** been tested. Check them on your computer.

## Scope
This is a visual engineering model, not a working circuit. Waveforms, heart rate and AI scores are simulated.

## Hardware points to resolve before building
1. PCM1808 needs a 5 V analog rail as well as 3.3 V. Add a boost converter or pick a 3.3 V ADC.
2. The electronics module blocks the acoustic path to the ears unless you add a sealed pass-through duct or a speaker.
3. A stock 0.96 inch SSD1306 is 128 x 64, smaller than the screen in the reference picture.
4. ESP32-S3 has Bluetooth LE only.
5. A 1200 to 2000 mAh cell may not fit a slim pod. Check real dimensions.
6. Use a protected TP4056 board and a protected cell. Do not use on a person while charging.
7. MAX4466 breakouts include their own microphone and filtering; check their low-frequency response for heart sounds.
