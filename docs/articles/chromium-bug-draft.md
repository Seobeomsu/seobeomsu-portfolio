# DRAFT — NOT SUBMITTED, needs standalone repro confirmation

> Do not file this until `repro/01-lose-context.html` (or a smaller page) reproduces the hang outside the portfolio.
> Fill in every `TODO` first. Everything below the line is written as the report would be filed.
> Root cause is SUSPECTED, not confirmed. The fix in the portfolio (not losing contexts) has not yet been re-checked in Chrome either.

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

### Actual

TODO: confirm with the standalone page. In the original site (a Next.js static export, production build), the same sequence happened right after page load, and the renderer hung: the tab stopped painting and stopped responding to input.

The same site without that sequence did not hang. That included a single drawable canvas and a build that cleans up without `loseContext()`. TODO: confirm both in Chrome.

### Additional information

- JavaScript was ruled out as far as possible. The real production bundle was run headlessly in jsdom with HTML-in-Canvas, WebGL2 and IntersectionObserver stubbed. It settled with no requestAnimationFrame or `paint` loop. The only difference specific to the hanging build was the create → ~20 ms → 0×0 resize + `loseContext()` sequence on the off-screen drawable canvas.
- Not yet isolated: whether the trigger is `loseContext()` itself, the 0×0 resize, losing a context right after creating it, the canvas being off-screen, or having three drawable WebGL canvases on the page. The repro page has modes B (loseContext only), C (0×0 only) and D (1×1 only, control) to separate these. TODO: record which modes hang.
- Workaround used on the site: never call `loseContext()`. Release GPU resources, shrink the backing store to 1×1, stop the rAF loop, and later rebuild the scene on the same context.
- A second, separate hang may also exist (even less certain). A focusable `<svg role="application">` with about 30 or more child nodes changing every 250 ms inside a drawable element hung the production build but not the dev server. See `repro/02-role-application-svg.html`. If it reproduces, file it as its own report.
- Crash/hang IDs: TODO (chrome://crashes, or a trace from chrome://tracing / Perfetto if the renderer can be captured)
