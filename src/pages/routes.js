import { withBase } from "../lib/paths.js";
import { SITE_CONFIG } from "../lib/config.js";

export const TOOL_CATALOG = [
  {
    route: "/merge-pdf/",
    category: "PDF Tools",
    shortName: "Merge PDF",
    summary: "Combine multiple PDF files in any order locally in your browser.",
  },
  {
    route: "/compress-pdf/",
    category: "PDF Tools",
    shortName: "Compress PDF",
    summary: "Shrink PDF file sizes with lossless stream optimization or raster downscaling.",
  },
  {
    route: "/split-pdf/",
    category: "PDF Tools",
    shortName: "Split PDF",
    summary: "Extract specific page ranges or split every page into separate PDFs (ZIP).",
  },
  {
    route: "/pdf-to-jpg/",
    category: "PDF Tools",
    shortName: "PDF to JPG",
    summary: "Render PDF pages to high-quality JPG images locally with custom DPI.",
  },
  {
    route: "/image-resizer/",
    category: "Image Tools",
    shortName: "Image Resizer & Compressor",
    summary: "Resize images by pixel dimensions or percentage and compress file size.",
  },
  {
    route: "/image-converter/",
    category: "Image Tools",
    shortName: "WebP / PNG / JPG Converter",
    summary: "Convert images between WebP, PNG, and JPG locally with quality control.",
  },
  {
    route: "/csv-json/",
    category: "Data Tools",
    shortName: "CSV ↔ JSON Converter",
    summary: "RFC-4180 compliant bidirectional CSV and JSON converter with pretty/minify toggle.",
  },
  {
    route: "/mortgage-calculator/",
    category: "Calculators",
    shortName: "Mortgage Calculator",
    summary: "Monthly payment breakdown with taxes, insurance, HOA, and CSV amortization schedule.",
  },
  {
    route: "/compound-interest-calculator/",
    category: "Calculators",
    shortName: "Compound Interest Calculator",
    summary: "Project investment growth with visual SVG chart and year-by-year table.",
  },
  {
    route: "/percentage-calculator/",
    category: "Calculators",
    shortName: "Percentage Calculator",
    summary: "Instant 4-mode calculator for % of, what %, % change, and reverse percentage.",
  },
];

function renderHubBody() {
  const groups = [
    { id: "pdf-tools", label: "PDF Tools", cat: "PDF Tools" },
    { id: "image-tools", label: "Image Tools", cat: "Image Tools" },
    { id: "data-tools", label: "Data & Developer Tools", cat: "Data Tools" },
    { id: "calculators", label: "Financial & Everyday Calculators", cat: "Calculators" },
  ];

  return groups
    .map((g) => {
      const items = TOOL_CATALOG.filter((t) => t.category === g.cat);
      return `
      <section id="${g.id}">
        <h2 class="category-title">${g.label}</h2>
        <div class="tools-grid">
          ${items
            .map(
              (t) => `
            <a class="tool-tile" href="${withBase(t.route)}">
              <span class="tool-tile-tag">${t.category}</span>
              <h3>${t.shortName}</h3>
              <p>${t.summary}</p>
            </a>`
            )
            .join("")}
        </div>
      </section>`;
    })
    .join("");
}

export function getAllPages() {
  return [
    // 0. Hub
    {
      route: "/",
      title: "BrowserTools — Free Private Online PDF, Image, CSV & Calculator Tools",
      description:
        "100% browser-local PDF tools, image resizer & converter, CSV/JSON converter, and financial calculators. Files never leave your device.",
      h1: "Fast, Private Browser Tools & Calculators",
      lead: "Every PDF, image, data, and financial tool runs 100% locally in your browser. Zero uploads, zero waiting, zero account required.",
      bodyHtml: renderHubBody(),
      seoHtml: `
        <h2>Why Browser-Local Tools?</h2>
        <p>Most online PDF and image utilities upload your sensitive tax forms, contracts, and photos to remote servers. BrowserTools executes directly inside your browser using modern JavaScript, Canvas, and Web Crypto — meaning your files never cross the network and results are instant.</p>
        <h3>Free Forever + Optional ${SITE_CONFIG.proPriceDisplay} Lifetime Pro</h3>
        <p>Every single tool works for free with no watermarks and no sign-up. Need to batch-process dozens of images or PDFs at once? Unlock <a href="${withBase("/pro/")}">BrowserTools Pro (${SITE_CONFIG.proPriceDisplay} one-time)</a> with an offline cryptographic license key.</p>
      `,
      faqs: [
        {
          q: "Do my files ever get uploaded to a server?",
          a: "No. Every PDF, image, CSV, and calculation runs 100% locally inside your browser tab. You can even disconnect from the internet after loading a tool page and it will still work.",
        },
        {
          q: "What does the $19 one-time Pro unlock include?",
          a: "Pro unlocks unlimited batch processing (such as merging unlimited PDFs or batch resizing/converting dozens of images into a single ZIP) and hides optional ad slots (when enabled). It is a one-time payment with offline Ed25519 license verification.",
        },
      ],
      scriptBundle: null,
      isTool: false,
    },

    // 1. Merge PDF
    {
      route: "/merge-pdf/",
      title: "Merge PDF Online Free — Combine PDF Files Locally",
      description:
        "Combine and reorder multiple PDF files directly in your browser. 100% client-side with zero uploads and no watermarks.",
      h1: "Merge PDF Files",
      lead: "Combine multiple PDF documents into a single file in seconds. Reorder pages cleanly — everything happens locally on your device.",
      isTool: true,
      scriptBundle: "merge-pdf.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="pdf-dropzone" class="dropzone" tabindex="0" role="button" aria-label="Select or drop PDF files">
          <div class="dropzone-title">Drop PDF files here or click to browse</div>
          <div class="dropzone-sub">Free tier merges up to 2 PDFs at once · <a href="${withBase("/pro/")}">Pro unlocks unlimited PDFs</a></div>
          <input id="pdf-input" type="file" accept="application/pdf,.pdf" multiple hidden />
        </div>

        <div id="pro-gate-slot" hidden></div>

        <div class="controls-grid">
          <div class="field">
            <label for="output-filename">Output Filename</label>
            <input id="output-filename" type="text" value="merged.pdf" placeholder="merged.pdf" />
          </div>
          <div class="field">
            <label>Selection</label>
            <div id="file-count-label" style="padding:10px 0;font-weight:600;">0 files selected</div>
          </div>
        </div>

        <div id="pdf-file-list" class="file-list"></div>

        <div class="btn-row">
          <button id="merge-btn" type="button" class="btn btn-primary" disabled>Merge PDFs &amp; Download</button>
          <button id="clear-btn" type="button" class="btn btn-ghost" disabled>Clear List</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
      </section>`,
      seoHtml: `
        <h2>How to Merge PDFs Without Uploading Them</h2>
        <p>Add two or more PDF files, arrange them in the exact order you want using the up/down arrows, choose your output filename, and click <strong>Merge PDFs &amp; Download</strong>. BrowserTools combines all pages locally in memory using <code>pdf-lib</code> and saves the merged PDF straight to your computer.</p>
      `,
      faqs: [
        {
          q: "Is there a file size limit for merging PDFs?",
          a: "Because merging runs locally in your browser rather than on a remote server, there is no artificial server upload cap — only your device's available memory.",
        },
        {
          q: "How many PDFs can I merge at once?",
          a: "The free tier merges up to 2 PDFs at once. BrowserTools Pro ($19 one-time) unlocks unlimited batch PDF merging.",
        },
      ],
    },

    // 2. Compress PDF
    {
      route: "/compress-pdf/",
      title: "Compress PDF Online Free — Reduce PDF File Size Locally",
      description:
        "Shrink PDF file sizes right in your browser with lossless stream optimization or balanced/strong raster compression. Zero uploads.",
      h1: "Compress PDF",
      lead: "Reduce PDF file size locally with lossless object-stream optimization or adjustable raster downscaling. See exact before-and-after savings.",
      isTool: true,
      scriptBundle: "compress-pdf.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="pdf-dropzone" class="dropzone" tabindex="0" role="button">
          <div class="dropzone-title">Drop a PDF here or click to select</div>
          <div class="dropzone-sub">Single PDF free · <a href="${withBase("/pro/")}">Pro unlocks multi-PDF batch compression</a></div>
          <input id="pdf-input" type="file" accept="application/pdf,.pdf" multiple hidden />
        </div>

        <div id="pro-gate-slot" hidden></div>

        <div class="controls-grid">
          <div class="field">
            <label for="compress-mode">Compression Mode</label>
            <select id="compress-mode">
              <option value="lossless">Lossless Structure Optimization (keeps crisp text)</option>
              <option value="balanced">Balanced Raster (108 DPI · smaller scans)</option>
              <option value="strong">Strong Raster (72 DPI · maximum size reduction)</option>
            </select>
          </div>
          <div class="field" id="raster-options" hidden>
            <label for="jpeg-quality">JPEG Page Quality: <span id="jpeg-quality-val">72%</span></label>
            <input id="jpeg-quality" type="range" min="30" max="95" value="72" />
          </div>
        </div>

        <div id="compress-file-list" class="file-list"></div>

        <div class="btn-row">
          <button id="compress-btn" type="button" class="btn btn-primary" disabled>Compress PDF &amp; Download</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
        <div id="compress-results" class="file-list"></div>
      </section>`,
      seoHtml: `
        <h2>Lossless vs. Raster PDF Compression</h2>
        <p><strong>Lossless Structure Optimization</strong> strips redundant metadata and repacks PDF objects using compressed object streams while keeping vector text sharp and searchable. <strong>Balanced</strong> and <strong>Strong Raster</strong> modes render heavy image-based or scanned pages to optimized JPEGs locally, dramatically shrinking large scans for email or upload portals.</p>
      `,
      faqs: [
        {
          q: "Which mode should I pick for a scanned PDF?",
          a: "Pick Balanced Raster or Strong Raster for scanned documents or photo-heavy PDFs. Pick Lossless Structure Optimization for text-heavy contracts where selectable text matters.",
        },
        {
          q: "Are my confidential PDFs uploaded anywhere?",
          a: "Never. Both lossless optimization and raster rendering run 100% locally in your browser.",
        },
      ],
    },

    // 3. Split PDF
    {
      route: "/split-pdf/",
      title: "Split PDF Online Free — Extract Pages or Split Every Page",
      description:
        "Extract specific page ranges (like 1-3, 5) or split every page of a PDF into separate PDF files packaged in a ZIP. 100% browser-local.",
      h1: "Split PDF",
      lead: "Extract exact page ranges into a new PDF or burst every page into individual PDF files downloaded as a ZIP.",
      isTool: true,
      scriptBundle: "split-pdf.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="pdf-dropzone" class="dropzone" tabindex="0" role="button">
          <div class="dropzone-title">Drop a PDF here or click to browse</div>
          <div class="dropzone-sub">Runs 100% locally · Supports custom ranges like 1-3, 5, 8-10</div>
          <input id="pdf-input" type="file" accept="application/pdf,.pdf" hidden />
        </div>

        <div id="split-file-info" class="status-banner status-info" hidden></div>

        <div class="controls-grid">
          <div class="field">
            <label for="split-mode">Split Mode</label>
            <select id="split-mode">
              <option value="range">Extract Page Range → Single PDF</option>
              <option value="every">Split Every Page → Individual PDFs (ZIP)</option>
            </select>
          </div>
          <div class="field" id="range-input-group">
            <label for="page-range-input">Page Range</label>
            <input id="page-range-input" type="text" placeholder="e.g. 1-3, 5" />
          </div>
        </div>

        <div class="btn-row">
          <button id="split-btn" type="button" class="btn btn-primary" disabled>Split PDF &amp; Download</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
      </section>`,
      seoHtml: `
        <h2>How to Extract Specific PDF Pages</h2>
        <p>Select your PDF, enter page numbers or ranges separated by commas (for example <code>1-3, 5, 8-10</code>), and click <strong>Split PDF &amp; Download</strong>. Need every page as its own file? Switch to <strong>Split Every Page</strong> to generate a ready-to-unzip archive locally.</p>
      `,
      faqs: [
        {
          q: "What page range syntax is supported?",
          a: "Use single page numbers and hyphenated ranges separated by commas, such as 1-3, 5, 9-12. Page numbering starts at 1.",
        },
        {
          q: "Does splitting a PDF reduce text or image quality?",
          a: "No. Pages are copied losslessly at the PDF object level without re-encoding.",
        },
      ],
    },

    // 4. PDF to JPG
    {
      route: "/pdf-to-jpg/",
      title: "PDF to JPG Converter Free — Render PDF Pages to Images Locally",
      description:
        "Convert PDF pages to crisp JPG images right in your browser with custom DPI (72–300) and JPEG quality. Download single JPGs or a ZIP.",
      h1: "PDF to JPG Converter",
      lead: "Render every page of a PDF into high-resolution JPG images locally using your browser's canvas engine.",
      isTool: true,
      scriptBundle: "pdf-to-jpg.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="pdf-dropzone" class="dropzone" tabindex="0" role="button">
          <div class="dropzone-title">Drop a PDF here or click to select</div>
          <div class="dropzone-sub">Renders locally via bundled PDF.js — zero server upload</div>
          <input id="pdf-input" type="file" accept="application/pdf,.pdf" hidden />
        </div>

        <div id="selected-pdf-label" class="status-banner status-info" hidden></div>

        <div class="controls-grid">
          <div class="field">
            <label for="dpi-select">Output Resolution (DPI)</label>
            <select id="dpi-select">
              <option value="72">72 DPI (Web / Compact)</option>
              <option value="150" selected>150 DPI (Standard Sharp)</option>
              <option value="200">200 DPI (High Quality)</option>
              <option value="300">300 DPI (Print Quality)</option>
            </select>
          </div>
          <div class="field">
            <label for="jpg-quality">JPEG Quality: <span id="jpg-quality-val">90%</span></label>
            <input id="jpg-quality" type="range" min="50" max="98" value="90" />
          </div>
        </div>

        <div class="btn-row">
          <button id="convert-btn" type="button" class="btn btn-primary" disabled>Convert PDF to JPG</button>
          <button id="download-zip-btn" type="button" class="btn btn-secondary" hidden>Download All as ZIP</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
        <div id="jpg-gallery" class="thumb-grid"></div>
      </section>`,
      seoHtml: `
        <h2>Convert PDF Pages to High-Resolution JPGs Offline</h2>
        <p>BrowserTools bundles PDF.js locally so pages render cleanly on an HTML5 Canvas without sending your document across the internet. Choose 150 DPI for fast sharing or 300 DPI for print-ready slides and handouts.</p>
      `,
      faqs: [
        {
          q: "Can I download all converted pages at once?",
          a: "Yes. When a PDF has 2 or more pages, a Download All as ZIP button appears automatically so you can grab every JPG in one click.",
        },
        {
          q: "What DPI should I choose?",
          a: "150 DPI is ideal for screens, emails, and slides. Use 300 DPI when you need crisp fine text or print output.",
        },
      ],
    },

    // 5. Image Resizer & Compressor
    {
      route: "/image-resizer/",
      title: "Image Resizer & Compressor — Resize and Shrink Photos Locally",
      description:
        "Resize images by exact pixels or percentage and compress file size right in your browser with instant before/after comparison.",
      h1: "Image Resizer & Compressor",
      lead: "Resize JPG, PNG, and WebP photos by dimensions or percentage and shrink file sizes locally with instant preview.",
      isTool: true,
      scriptBundle: "image-resizer.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="img-dropzone" class="dropzone" tabindex="0" role="button">
          <div class="dropzone-title">Drop JPG, PNG, or WebP images here or click to browse</div>
          <div class="dropzone-sub">Single image free · <a href="${withBase("/pro/")}">Pro unlocks unlimited batch resize + ZIP</a></div>
          <input id="img-input" type="file" accept="image/*" multiple hidden />
        </div>

        <div id="pro-gate-slot" hidden></div>

        <div class="controls-grid">
          <div class="field">
            <label for="resize-mode">Resize Mode</label>
            <select id="resize-mode">
              <option value="percent" selected>By Percentage</option>
              <option value="dimensions">By Pixel Dimensions</option>
            </select>
          </div>
          <div class="field" id="percent-fields">
            <label for="scale-percent">Scale: <span id="scale-percent-val">75%</span></label>
            <input id="scale-percent" type="range" min="10" max="200" value="75" />
          </div>
          <div class="field" id="dimension-fields" hidden>
            <label>Width × Height (px)</label>
            <div style="display:flex;gap:8px;">
              <input id="target-width" type="number" min="1" placeholder="Width" />
              <input id="target-height" type="number" min="1" placeholder="Height" />
            </div>
            <label style="margin-top:4px;font-weight:500;"><input id="lock-aspect" type="checkbox" checked /> Lock aspect ratio</label>
          </div>
          <div class="field">
            <label for="output-format">Output Format</label>
            <select id="output-format">
              <option value="keep">Keep Original Format</option>
              <option value="image/webp">WebP (Smallest)</option>
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG (Lossless)</option>
            </select>
          </div>
          <div class="field">
            <label for="img-quality">Quality: <span id="img-quality-val">82%</span></label>
            <input id="img-quality" type="range" min="20" max="100" value="82" />
          </div>
        </div>

        <div id="img-file-list" class="file-list"></div>

        <div class="btn-row">
          <button id="resize-btn" type="button" class="btn btn-primary" disabled>Resize &amp; Compress</button>
          <button id="download-zip-btn" type="button" class="btn btn-secondary" hidden>Download All as ZIP</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
        <div id="resize-results" class="thumb-grid"></div>
      </section>`,
      seoHtml: `
        <h2>Optimize Images for Web, Email, and Social Media</h2>
        <p>Using your browser's high-quality Canvas resampling, BrowserTools resizes and compresses images without uploading your photos to third-party servers. Switching the output format to WebP at 80–85% quality often cuts file sizes by 50–80% with virtually identical visual clarity.</p>
      `,
      faqs: [
        {
          q: "Can I resize multiple images at once?",
          a: "Free tier processes one image at a time. BrowserTools Pro ($19 one-time) unlocks unlimited batch resizing and downloads all processed images in a single ZIP file.",
        },
        {
          q: "Does aspect ratio locking prevent distortion?",
          a: "Yes. With Lock aspect ratio checked, your image is scaled proportionally to fit within your target width and height without stretching.",
        },
      ],
    },

    // 6. WebP / PNG / JPG Converter
    {
      route: "/image-converter/",
      title: "WebP / PNG / JPG Image Converter — Convert Formats Locally",
      description:
        "Convert images between WebP, PNG, and JPG directly in your browser with quality control and transparent background fill options.",
      h1: "WebP / PNG / JPG Converter",
      lead: "Convert images cleanly between WebP, PNG, and JPG right on your device. Instant preview, zero uploads.",
      isTool: true,
      scriptBundle: "image-converter.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="img-dropzone" class="dropzone" tabindex="0" role="button">
          <div class="dropzone-title">Drop WebP, PNG, or JPG images here or click to browse</div>
          <div class="dropzone-sub">Single image free · <a href="${withBase("/pro/")}">Pro unlocks unlimited batch conversion + ZIP</a></div>
          <input id="img-input" type="file" accept="image/*" multiple hidden />
        </div>

        <div id="pro-gate-slot" hidden></div>

        <div class="controls-grid">
          <div class="field">
            <label for="target-format">Convert To</label>
            <select id="target-format">
              <option value="image/webp">WebP (.webp)</option>
              <option value="image/png">PNG (.png)</option>
              <option value="image/jpeg">JPG (.jpg)</option>
            </select>
          </div>
          <div class="field">
            <label for="conv-quality">Quality (JPG / WebP): <span id="conv-quality-val">90%</span></label>
            <input id="conv-quality" type="range" min="20" max="100" value="90" />
          </div>
          <div class="field">
            <label for="jpg-bg-color">Transparent Fill (for JPG)</label>
            <input id="jpg-bg-color" type="color" value="#ffffff" style="height:42px;padding:4px;" />
          </div>
        </div>

        <div id="conv-file-list" class="file-list"></div>

        <div class="btn-row">
          <button id="convert-btn" type="button" class="btn btn-primary" disabled>Convert Images</button>
          <button id="download-zip-btn" type="button" class="btn btn-secondary" hidden>Download All as ZIP</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
        <div id="conv-results" class="thumb-grid"></div>
      </section>`,
      seoHtml: `
        <h2>Choosing Between WebP, PNG, and JPG</h2>
        <p><strong>WebP</strong> delivers the smallest files for websites with optional transparency. <strong>PNG</strong> is lossless and ideal for logos, UI screenshots, and sharp graphics. <strong>JPG</strong> offers universal compatibility for photos and older software.</p>
      `,
      faqs: [
        {
          q: "What happens to transparent areas when converting PNG to JPG?",
          a: "Because JPG does not support transparency, BrowserTools fills transparent pixels with your chosen background color (white by default).",
        },
        {
          q: "Does this work offline?",
          a: "Yes. All image decoding and encoding uses your browser's native Canvas API.",
        },
      ],
    },

    // 7. CSV <-> JSON Converter
    {
      route: "/csv-json/",
      title: "CSV to JSON & JSON to CSV Converter — RFC-4180 Offline Tool",
      description:
        "Bidirectional RFC-4180 CSV ↔ JSON converter. Handles quoted fields, embedded commas, and multiline cells locally in your browser.",
      h1: "CSV ↔ JSON Converter",
      lead: "Convert cleanly between CSV and JSON with full RFC-4180 support for quoted fields, commas, and multiline values.",
      isTool: true,
      scriptBundle: "csv-json.js",
      bodyHtml: `
      <section class="tool-card">
        <div class="controls-grid">
          <div class="field">
            <label for="conv-direction">Conversion Direction</label>
            <select id="conv-direction">
              <option value="csv-to-json">CSV → JSON</option>
              <option value="json-to-csv">JSON → CSV</option>
            </select>
          </div>
          <div class="field">
            <label for="delimiter-select">Delimiter</label>
            <select id="delimiter-select">
              <option value=",">Comma (,)</option>
              <option value=";">Semicolon (;)</option>
              <option value="\t">Tab (TSV)</option>
            </select>
          </div>
          <div class="field">
            <label for="data-file-input">Load from File</label>
            <input id="data-file-input" type="file" accept=".csv,.json,.txt,.tsv" />
          </div>
        </div>

        <div class="checkbox-row">
          <label><input id="has-header" type="checkbox" checked /> First row is header</label>
          <label><input id="parse-types" type="checkbox" /> Auto-parse numbers &amp; booleans</label>
          <label><input id="pretty-json" type="checkbox" checked /> Pretty-print JSON</label>
          <span id="conv-stats" class="pill" style="margin-left:auto;">Ready</span>
        </div>

        <div class="split-grid">
          <div class="field">
            <label for="input-area">Input</label>
            <textarea id="input-area" placeholder="Paste CSV or JSON here, or load a file above…"></textarea>
          </div>
          <div class="field">
            <label for="output-area">Output</label>
            <textarea id="output-area" readonly placeholder="Converted output appears here…"></textarea>
          </div>
        </div>

        <div class="btn-row">
          <button id="convert-btn" type="button" class="btn btn-primary">Convert</button>
          <button id="swap-btn" type="button" class="btn btn-secondary">Swap Direction ⇄</button>
          <button id="sample-btn" type="button" class="btn btn-ghost">Load Sample</button>
          <button id="copy-btn" type="button" class="btn btn-secondary">Copy Output</button>
          <button id="download-btn" type="button" class="btn btn-secondary">Download File</button>
        </div>

        <div id="tool-status" class="status-banner" hidden></div>
      </section>`,
      seoHtml: `
        <h2>RFC-4180 Compliant CSV &amp; JSON Conversion</h2>
        <p>Simple split-by-comma scripts break the moment a spreadsheet contains addresses, currency strings, quotes, or multiline notes. BrowserTools uses a stateful RFC-4180 parser that accurately handles quoted fields, escaped double-quotes (<code>""</code>), embedded commas, and CR/LF line breaks — all locally so your customer lists and exports never touch a third-party server.</p>
      `,
      faqs: [
        {
          q: "Does it preserve commas and newlines inside quoted CSV fields?",
          a: "Yes. Quoted fields with embedded commas, newlines, and escaped double quotes are parsed and serialized strictly according to RFC-4180.",
        },
        {
          q: "How are nested JSON objects handled when converting JSON to CSV?",
          a: "Nested objects and arrays are serialized cleanly as compact JSON strings inside properly escaped CSV cells.",
        },
      ],
    },

    // 8. Mortgage Calculator
    {
      route: "/mortgage-calculator/",
      title: "Mortgage Calculator with Amortization Schedule & CSV Export",
      description:
        "Calculate monthly mortgage payments including principal, interest, property tax, home insurance, and HOA. View and export full amortization schedule.",
      h1: "Mortgage Calculator",
      lead: "Estimate your exact monthly housing payment with taxes, insurance, and HOA, plus a full amortization schedule you can export to CSV.",
      isTool: true,
      scriptBundle: "mortgage-calculator.js",
      bodyHtml: `
      <section class="tool-card">
        <div class="controls-grid">
          <div class="field">
            <label for="home-price">Home Price ($)</label>
            <input id="home-price" type="number" min="0" step="1000" value="425000" />
          </div>
          <div class="field">
            <label for="down-payment">Down Payment</label>
            <div style="display:flex;gap:8px;">
              <input id="down-payment" type="number" min="0" step="1" value="20" />
              <select id="down-type" style="width:84px;">
                <option value="percent" selected>%</option>
                <option value="dollar">$</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="interest-rate">Interest Rate (% APR)</label>
            <input id="interest-rate" type="number" min="0" max="30" step="0.05" value="6.5" />
          </div>
          <div class="field">
            <label for="loan-term">Loan Term (Years)</label>
            <select id="loan-term">
              <option value="10">10 Years</option>
              <option value="15">15 Years</option>
              <option value="20">20 Years</option>
              <option value="30" selected>30 Years</option>
            </select>
          </div>
          <div class="field">
            <label for="property-tax">Annual Property Tax ($)</label>
            <input id="property-tax" type="number" min="0" step="100" value="4800" />
          </div>
          <div class="field">
            <label for="home-insurance">Annual Home Insurance ($)</label>
            <input id="home-insurance" type="number" min="0" step="100" value="1500" />
          </div>
          <div class="field">
            <label for="monthly-hoa">Monthly HOA ($)</label>
            <input id="monthly-hoa" type="number" min="0" step="10" value="0" />
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight">
            <div class="kpi-label">Total Monthly Payment</div>
            <div id="out-monthly-total" class="kpi-value">$0.00</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Principal &amp; Interest</div>
            <div id="out-monthly-pi" class="kpi-value">$0.00</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Loan Amount</div>
            <div id="out-loan-amount" class="kpi-value">$0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Interest Paid</div>
            <div id="out-total-interest" class="kpi-value">$0</div>
          </div>
        </div>

        <div id="payment-bar" class="breakdown-bar" aria-label="Monthly payment breakdown bar"></div>
        <div class="legend-row">
          <span><span class="legend-dot seg-pi"></span>P&amp;I: <strong id="out-monthly-pi-leg"></strong></span>
          <span><span class="legend-dot seg-tax"></span>Tax: <strong id="out-monthly-tax">$0</strong>/mo</span>
          <span><span class="legend-dot seg-ins"></span>Insurance: <strong id="out-monthly-ins">$0</strong>/mo</span>
          <span><span class="legend-dot seg-hoa"></span>HOA: <strong id="out-monthly-hoa">$0</strong>/mo</span>
          <span>Down: <strong id="out-down-amount">$0</strong></span>
          <span>Total Loan Cost: <strong id="out-total-cost">$0</strong></span>
        </div>

        <div class="btn-row" style="justify-content:space-between;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <label for="schedule-view" style="font-weight:600;font-size:0.9rem;">Amortization Schedule:</label>
            <select id="schedule-view" style="padding:7px 10px;border:1px solid var(--border-strong);border-radius:6px;">
              <option value="yearly" selected>Yearly Summary</option>
              <option value="monthly">Month-by-Month</option>
            </select>
          </div>
          <button id="export-csv-btn" type="button" class="btn btn-secondary btn-sm">Download Amortization CSV</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Payment</th>
                <th>Principal</th>
                <th>Interest</th>
                <th>Remaining Balance</th>
              </tr>
            </thead>
            <tbody id="amort-tbody"></tbody>
          </table>
        </div>
      </section>`,
      seoHtml: `
        <h2>How Your Monthly Mortgage Payment Is Calculated</h2>
        <p>Your fixed-rate monthly principal and interest payment uses the standard amortization formula <code>M = P · [r(1+r)^n] / [(1+r)^n - 1]</code>, where <code>P</code> is your loan amount, <code>r</code> is your monthly interest rate, and <code>n</code> is the total number of monthly payments. Adding monthly property tax, homeowners insurance, and HOA gives your realistic all-in housing budget.</p>
      `,
      faqs: [
        {
          q: "Can I enter my down payment as either a dollar amount or percentage?",
          a: "Yes. Switch the dropdown next to Down Payment between % and $ at any time to compare scenarios instantly.",
        },
        {
          q: "Can I export the amortization schedule to Excel or Google Sheets?",
          a: "Yes. Click Download Amortization CSV to save the complete month-by-month payment, principal, interest, and balance schedule.",
        },
      ],
    },

    // 9. Compound Interest Calculator
    {
      route: "/compound-interest-calculator/",
      title: "Compound Interest Calculator — Growth Chart & Yearly Table",
      description:
        "Calculate compound interest with monthly contributions, flexible compounding frequencies, an interactive SVG growth chart, and CSV export.",
      h1: "Compound Interest Calculator",
      lead: "See how your savings or investments grow over time with recurring contributions, compounding frequency control, and a visual chart.",
      isTool: true,
      scriptBundle: "compound-interest-calculator.js",
      bodyHtml: `
      <section class="tool-card">
        <div class="controls-grid">
          <div class="field">
            <label for="ci-principal">Initial Principal ($)</label>
            <input id="ci-principal" type="number" min="0" step="500" value="10000" />
          </div>
          <div class="field">
            <label for="ci-monthly">Monthly Contribution ($)</label>
            <input id="ci-monthly" type="number" min="0" step="50" value="500" />
          </div>
          <div class="field">
            <label for="ci-rate">Annual Interest Rate (%)</label>
            <input id="ci-rate" type="number" min="0" max="50" step="0.1" value="8" />
          </div>
          <div class="field">
            <label for="ci-freq">Compounding Frequency</label>
            <select id="ci-freq">
              <option value="365">Daily (365/yr)</option>
              <option value="12" selected>Monthly (12/yr)</option>
              <option value="4">Quarterly (4/yr)</option>
              <option value="1">Annually (1/yr)</option>
            </select>
          </div>
          <div class="field">
            <label for="ci-years">Time Horizon (Years)</label>
            <input id="ci-years" type="number" min="1" max="80" value="20" />
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight">
            <div class="kpi-label">Final Balance</div>
            <div id="out-final-balance" class="kpi-value">$0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Contributions</div>
            <div id="out-total-contrib" class="kpi-value">$0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Interest Earned</div>
            <div id="out-total-interest" class="kpi-value">$0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Growth Multiple</div>
            <div id="out-growth-mult" class="kpi-value">0×</div>
          </div>
        </div>

        <div class="legend-row">
          <span><span class="legend-dot" style="background:#2563eb;"></span>Principal &amp; Contributions</span>
          <span><span class="legend-dot" style="background:#10b981;"></span>Compound Interest Earned</span>
        </div>
        <div id="growth-chart"></div>

        <div class="btn-row" style="justify-content:flex-end;margin-bottom:10px;">
          <button id="export-ci-csv" type="button" class="btn btn-secondary btn-sm">Download Yearly Table CSV</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Year</th>
                <th>Start Balance</th>
                <th>Yearly Contributions</th>
                <th>Yearly Interest</th>
                <th>End Balance</th>
              </tr>
            </thead>
            <tbody id="ci-tbody"></tbody>
          </table>
        </div>
      </section>`,
      seoHtml: `
        <h2>The Power of Compounding + Consistent Contributions</h2>
        <p>Compound interest earns returns not only on your original principal and monthly deposits, but also on every dollar of prior interest. Over long horizons (15–30 years), the green interest portion of your balance often grows larger than everything you contributed out of pocket.</p>
      `,
      faqs: [
        {
          q: "How does compounding frequency affect my final balance?",
          a: "More frequent compounding (such as daily or monthly vs. annually) earns interest on interest slightly sooner, increasing your effective annual yield (APY).",
        },
        {
          q: "Are my financial numbers saved or sent anywhere?",
          a: "No. Everything is calculated instantaneously inside your browser with zero tracking or server calls.",
        },
      ],
    },

    // 10. Percentage Calculator
    {
      route: "/percentage-calculator/",
      title: "Percentage Calculator — All 4 Everyday Modes Instant",
      description:
        "Fast, instant 4-mode percentage calculator: X% of Y, X is what % of Y, percentage increase/decrease, and reverse percentage.",
      h1: "Percentage Calculator",
      lead: "All four everyday percentage calculations side-by-side with instant results as you type.",
      isTool: true,
      scriptBundle: "percentage-calculator.js",
      bodyHtml: `
      <section class="tool-card">
        <div class="pct-grid">
          <div class="pct-box">
            <h3>1. What is X% of Y?</h3>
            <div class="pct-inline">
              <span>What is</span>
              <input id="m1-x" type="number" step="any" value="15" aria-label="Percentage X" />
              <span>% of</span>
              <input id="m1-y" type="number" step="any" value="240" aria-label="Base value Y" />
              <span>?</span>
            </div>
            <div class="pct-result" id="m1-out">36</div>
          </div>

          <div class="pct-box">
            <h3>2. X is what % of Y?</h3>
            <div class="pct-inline">
              <input id="m2-x" type="number" step="any" value="45" aria-label="Part X" />
              <span>is what % of</span>
              <input id="m2-y" type="number" step="any" value="180" aria-label="Whole Y" />
              <span>?</span>
            </div>
            <div class="pct-result" id="m2-out">25%</div>
          </div>

          <div class="pct-box">
            <h3>3. Percentage Increase / Decrease</h3>
            <div class="pct-inline">
              <span>From</span>
              <input id="m3-a" type="number" step="any" value="80" aria-label="Starting value" />
              <span>to</span>
              <input id="m3-b" type="number" step="any" value="100" aria-label="Ending value" />
            </div>
            <div class="pct-result" id="m3-out">+25% (increase)</div>
          </div>

          <div class="pct-box">
            <h3>4. Reverse Percentage</h3>
            <div class="pct-inline">
              <input id="m4-val" type="number" step="any" value="120" aria-label="Final value" />
              <select id="m4-mode" style="width:auto;" aria-label="Reverse mode">
                <option value="of">is X% of what?</option>
                <option value="after_increase">after +X% increase → original?</option>
                <option value="after_decrease">after -X% discount → original?</option>
              </select>
              <input id="m4-pct" type="number" step="any" value="20" aria-label="Percent X" />
              <span>%</span>
            </div>
            <div class="pct-result" id="m4-out">600</div>
          </div>
        </div>
      </section>`,
      seoHtml: `
        <h2>Quick Reference for Everyday Percentage Formulas</h2>
        <ul>
          <li><strong>X% of Y:</strong> <code>(X / 100) × Y</code></li>
          <li><strong>X is what % of Y:</strong> <code>(X / Y) × 100</code></li>
          <li><strong>% Change from A to B:</strong> <code>((B - A) / |A|) × 100</code></li>
          <li><strong>Original price before +X% tax:</strong> <code>Final / (1 + X / 100)</code></li>
        </ul>
      `,
      faqs: [
        {
          q: "How do I find the original price before a discount?",
          a: "Use Mode 4 (Reverse Percentage), choose 'after -X% discount → original?', enter the sale price and discount percent, and the original pre-discount price appears immediately.",
        },
      ],
    },

    // 11. Pro Unlock Page
    {
      route: "/pro/",
      title: "Unlock BrowserTools Pro — $19 One-Time Lifetime",
      description:
        "Unlock unlimited batch PDF & image processing with a $19 one-time lifetime BrowserTools Pro license. Pro also hides optional ad slots (when enabled).",
      h1: "BrowserTools Pro — One-Time Lifetime Unlock",
      lead: "Unlock unlimited batch processing across all PDF and image tools. Pay once, keep forever.",
      showAdSlots: false,
      isTool: false,
      scriptBundle: "pro.js",
      bodyHtml: `
      <section class="tool-card">
        <div id="pro-status-box" class="status-banner status-info">Checking license status…</div>

        <div class="split-grid" style="margin-top:20px;">
          <div style="border:1px solid var(--border);border-radius:10px;padding:20px;">
            <span class="pill pill-green">${SITE_CONFIG.proBillingLabel}</span>
            <h2 style="margin:10px 0 4px;font-size:2rem;">${SITE_CONFIG.proPriceDisplay} <span style="font-size:0.95rem;font-weight:500;color:var(--text-muted);">USD</span></h2>
            <p style="color:var(--text-muted);margin-top:0;">No subscription. Verified 100% offline via Ed25519 cryptography.</p>
            <ul style="padding-left:18px;color:var(--text-muted);">
              <li><strong>Unlimited batch processing</strong> across the PDF and image tools</li>
              <li><strong>Hides optional ad slots</strong> (when enabled)</li>
              <li><strong>Unlimited batch Merge PDF</strong> (free tier caps at 2 PDFs)</li>
              <li><strong>Unlimited batch Image Resize &amp; Convert</strong> with 1-click ZIP download</li>
              <li><strong>Unlimited batch Compress PDF</strong> into a ZIP archive</li>
              <li><strong>Offline license verification</strong> — no account or tracking required</li>
            </ul>
            <div class="btn-row">
              <a id="pro-checkout-link" class="btn btn-primary" href="#activate-key">Get Pro Lifetime — ${SITE_CONFIG.proPriceDisplay}</a>
            </div>
            <p class="pricing-note" style="font-size:0.9rem;margin:12px 0 6px;"><strong>${SITE_CONFIG.proPriceDisplay} one-time, lifetime. Prices in USD. Price includes any applicable Rhode Island sales tax. U.S. billing addresses only.</strong></p>
            <p class="refund-note" style="font-size:0.86rem;color:var(--text-muted);margin:6px 0 0;"><strong>Refunds &amp; disputes:</strong> If a payment is refunded (in full or in part) or disputed, your Pro license ends permanently. We won&rsquo;t issue or re-issue a key for that purchase, and the license stays ended even if a dispute is later resolved in your favor. Pro keys are checked offline in your browser, so a key you already saved may keep unlocking Pro, but your right to use it ends and you agree to stop using it and delete it. All sales are final unless the law requires otherwise. See <a href="${withBase("/terms/")}#refunds">Refunds &amp; disputes</a>.</p>
            <div id="pro-checkout-note" class="status-banner status-info" hidden>
              After payment you'll be taken to a page showing your <code>WC1</code> license key. Save it — you can also recover it from your Stripe receipt link or by emailing <a href="mailto:${SITE_CONFIG.supportEmail}">${SITE_CONFIG.supportEmail}</a>.
            </div>
          </div>

          <div id="activate-key" style="border:1px solid var(--border);border-radius:10px;padding:20px;">
            <h2 style="margin-top:0;font-size:1.2rem;">Already have a license key?</h2>
            <p style="color:var(--text-muted);font-size:0.92rem;">Paste your <code>WC1.&lt;payload&gt;.&lt;signature&gt;</code> key below. Verification happens locally in your browser using Web Crypto Ed25519.</p>
            <form id="license-form">
              <div class="field">
                <label for="license-key-input">WC1 License Key</label>
                <textarea id="license-key-input" style="min-height:110px;" placeholder="WC1.eyJ2IjoxLCJwcm9kdWN0IjoiYnJvd3NlcnRvb2xzIi..."></textarea>
              </div>
              <div class="btn-row">
                <button type="submit" class="btn btn-primary">Verify &amp; Activate Pro</button>
                <button id="deactivate-license-btn" type="button" class="btn btn-ghost" hidden>Remove License</button>
              </div>
            </form>
            <div id="license-feedback" class="status-banner" hidden></div>
          </div>
        </div>
      </section>`,
    },

    // 12. Privacy Policy
    {
      route: "/privacy/",
      title: "Privacy Policy",
      description: "BrowserTools privacy policy. All files and calculations stay 100% on your device.",
      h1: "Privacy Policy",
      lead: "Last updated: December 20, 2026 · Wild Canary, LLC",
      showAdSlots: false,
      isTool: false,
      bodyHtml: `
      <section class="tool-card">
        <h2>1. Your Files Never Leave Your Device</h2>
        <p>BrowserTools processes all PDFs, images, CSV/JSON data, and calculator inputs 100% client-side inside your web browser. We do not upload, inspect, log, or store any file you open in BrowserTools.</p>
        <h2>2. Local Browser Storage</h2>
        <p>If you activate a BrowserTools Pro license key, the key string is stored only in your browser's <code>localStorage</code> so Pro remains active across visits. License verification is performed completely offline using Ed25519 signatures.</p>
        <h2>3. Pro Purchases &amp; License Keys</h2>
        <p>BrowserTools runs its tools entirely in your browser. The files, inputs and calculations you use with the tools are never uploaded to Wild Canary, LLC or anyone else.</p>
        <p>If you buy BrowserTools Pro:</p>
        <ul>
          <li><strong>Stripe</strong> hosts the checkout page and processes your payment. Stripe collects your payment details, email address and billing address under <a href="https://stripe.com/privacy" rel="noopener">Stripe&rsquo;s Privacy Policy</a>. Wild Canary, LLC never receives or stores your full card number.</li>
          <li><strong>Wild Canary&rsquo;s license service</strong> (a Netlify Function) checks your checkout with Stripe to confirm the payment went through and has not been refunded or disputed. It then creates your <code>WC1</code> license key and shows it to you on the key page. The service has no database of its own and does not keep a separate record of your purchase; it looks up the checkout in Stripe each time a key is requested. It does not receive your tool files or inputs.</li>
          <li><strong>What&rsquo;s in your key.</strong> Each key contains the product and plan, the Stripe checkout reference, the issue date, and a shortened coded form of your email address (not the email address itself).</li>
          <li><strong>Activation</strong> happens offline in your browser. Your key is saved only in your browser&rsquo;s local storage.</li>
        </ul>
        <p>Hosting providers (Stripe and Netlify) may keep standard technical logs, such as IP address and request time, under their own policies.</p>
        <h2>4. Ads</h2>
        <p>BrowserTools does not currently load any advertising network. If optional, non-intrusive display ad slots are enabled in the future, activating Pro will hide them automatically.</p>
        <h2>5. Contact</h2>
        <p>Questions? Email <a href="mailto:${SITE_CONFIG.supportEmail}">${SITE_CONFIG.supportEmail}</a>.</p>
      </section>`,
    },

    // 13. Terms of Service
    {
      route: "/terms/",
      title: "Terms of Service",
      description: "Terms of service for BrowserTools by Wild Canary, LLC.",
      h1: "Terms of Service",
      lead: "Last updated: December 20, 2026 · Wild Canary, LLC",
      showAdSlots: false,
      isTool: false,
      bodyHtml: `
      <section class="tool-card">
        <h2>1. Use of BrowserTools</h2>
        <p>BrowserTools is provided by Wild Canary, LLC for lawful personal and commercial document, image, data, and calculation tasks. Because processing occurs locally on your device, you remain responsible for keeping backups of important files and verifying financial calculations before making decisions.</p>
        <h2>2. Pro Lifetime License</h2>
        <p>The ${SITE_CONFIG.proPriceDisplay} one-time Pro unlock grants you a personal, non-transferable license to use unlimited batch processing features across BrowserTools and to hide optional ad slots (when enabled). For license recovery or support, contact <a href="mailto:${SITE_CONFIG.supportEmail}">${SITE_CONFIG.supportEmail}</a>.</p>
        <h2 id="refunds">3. Refunds &amp; disputes</h2>
        <p>All sales are final unless the law requires otherwise. If a payment is refunded (in full or in part) or disputed, your Pro license ends permanently. This means:</p>
        <ul>
          <li>Your Pro license ends when the refund is made or the dispute is opened. If you open a dispute, the license stays ended even if the dispute is later withdrawn, resolved, or decided in your favor.</li>
          <li>We will not issue or re-issue a license key for that purchase.</li>
          <li>BrowserTools Pro keys are checked offline inside your browser, so we cannot switch off a key you already received. A key already saved may keep unlocking Pro.</li>
          <li>If your license has ended, you agree to stop using Pro features and to delete any saved key.</li>
        </ul>
        <p>If something went wrong with your purchase, please email <a href="mailto:${SITE_CONFIG.supportEmail}">${SITE_CONFIG.supportEmail}</a> before opening a dispute with your bank or card issuer, so we can try to fix it.</p>
        <p><strong>Prices, taxes and billing.</strong> BrowserTools Pro costs ${SITE_CONFIG.proPriceDisplay} as a one-time payment. Prices in USD. Price includes any applicable Rhode Island sales tax. U.S. billing addresses only. If your billing address is outside the United States or can&rsquo;t be confirmed, we can&rsquo;t complete your order and will refund it in full.</p>
        <h2>4. Disclaimer</h2>
        <p>Tools and calculators are provided "as is" for informational and productivity purposes and do not constitute financial, tax, or legal advice.</p>
      </section>`,
    },
  ];
}
