# DRAFT — NOT SUBMITTED, needs standalone repro confirmation

> Do not file this until `repro/01-lose-context.html` (or a smaller page) reproduces the hang outside the portfolio.
> Fill in every `TODO` first. Everything below the line is written as the report would be filed.
> Status: the workaround is verified in the portfolio (Chrome 158, production build). The root cause in Chrome is SUSPECTED, not confirmed. The standalone repros have not been run yet.

---

**Title:** Renderer hangs after WEBGL_lose_context.loseContext() on an off-screen `<canvas content="drawable">` (HTML-in-Canvas)

**Component (guess):** Blink>Canvas (possibly Internals>GPU)

**Chrome version:** 158.0.8127.89 (Official Build) (64-bit)
**OS:** Windows 11
**GPU:** TODO (copy from chrome://gpu)

**Repro link:** TODO (hosted copy of `repro/01-lose-context.html`)

### Steps to reproduce

1. Open the repro page in Chrome 158 (HTML-in-Canvas is available; the page checks `canvas.content === 'drawable'`, `requestPaint`, `getElementImageDefaultSize`, `updateElementGeometry`, `clearElementGeometry` and `WebGL2RenderingContext.prototype.texElementSubImage2D`).
2. Keep the defaults: mode A, target canvas placed about 200vh below the viewport, two extra on-screen drawable canvases.
3. Click "시작" (Start). The page then:
   - creates three `<canvas content="drawable">` elements, each with one `<div drawable>` child and a WebGL2 context;
   - in each canvas's `paint` event, uploads the child with `gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el)`, draws it, and calls `canvas.updateElementGeometry(el, { canvasTransform })`;
   - about 20 ms after creating the off-screen canvas's context, deletes its texture/program/buffer, sets `canvas.width = canvas.height = 0`, and calls `gl.getExtension('WEBGL_lose_context').loseContext()` (the `webglcontextlost` handler calls `preventDefault()`).
4. Watch the frame counter and the CSS spinner at the top of the page.

### Expected

The off-screen canvas gets `webglcontextlost`. The rest of the page keeps rendering and the tab stays responsive.

This matches what the original site does once `loseContext()` is removed. A production static build of the fixed version was tested in Chrome 158.0.8127.89 on Windows 11. It loads with two WebGL canvases and the hero renders. Scrolling down flattens the hero and shows the 3D timeline, and after scrolling back to the top the hero repaints. There is no hang.

### Actual

Standalone page: TODO (not yet run).

Original site, a Next.js production static export: with the build that runs the sequence above right after load, the renderer hangs within about 5 seconds. The tab stops painting and stops responding to input. This reproduced on both pages of the site that have three drawable WebGL canvases. The dev server was not used for this test.

### Additional information

- JavaScript was ruled out as far as possible. The real production bundle was run headlessly in jsdom with HTML-in-Canvas, WebGL2 and IntersectionObserver stubbed. It settled with no requestAnimationFrame or `paint` loop. The only difference specific to the hanging build was the create → ~20 ms → 0×0 resize + `loseContext()` sequence on the off-screen drawable canvas.
- Not yet isolated: whether the trigger is `loseContext()` itself, the 0×0 resize, losing a context right after creating it, the canvas being off-screen, or having three drawable WebGL canvases on the page. The repro page has modes B (loseContext only), C (0×0 only) and D (1×1 only, control) to separate these. TODO: record which modes hang.
- Workaround (verified on the site): never call `loseContext()`. Release GPU resources, shrink the backing store to 1×1, stop the rAF loop, wait for visibility information before creating any context, and later rebuild the scene on the same context.
- A separate hang, probably not HTML-in-Canvas specific: a focusable `<svg role="application">` with many child nodes changing every 250 ms hung the production build. It hung both inside a drawable canvas and in the plain 2D page with no canvas. `next dev` did not reproduce it. Moving the role and focus to a wrapper `<div>` and making the SVG `aria-hidden` fixed it, which was verified in Chrome 158. See `repro/02-role-application-svg.html`. If it reproduces standalone, file it as its own report, probably under an accessibility or SVG component rather than Canvas.
- Crash/hang IDs: TODO (chrome://crashes, or a trace from chrome://tracing / Perfetto if the renderer can be captured)
