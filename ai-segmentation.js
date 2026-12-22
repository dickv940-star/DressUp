/* VANNDIK DressUp — local browser human parsing (SCHP ATR, MIT model weights).
   The model runs on-device through ONNX Runtime Web. No photo is uploaded. */
window.VanndikSegmenter = (() => {
  const MODEL_URL = "https://huggingface.co/pirocheto/schp-atr-18/resolve/a54fa65e7e4f27f21011f652ffc0053ebb24b292/onnx/schp-atr-18-int8-static.onnx";
  const INPUT_SIZE = 512;
  let sessionPromise = null;

  async function load(onStatus) {
    if (!window.ort || !window.ort.InferenceSession) {
      throw new Error("ONNX Runtime Web belum termuat. Periksa koneksi internet lalu muat ulang halaman.");
    }
    if (!sessionPromise) {
      onStatus?.("Menyiapkan mesin AI di browser…");
      const ort = window.ort;
      try {
        ort.env.wasm.numThreads = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2));
        ort.env.wasm.proxy = false;
        ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
      } catch (_) {}
      sessionPromise = ort.InferenceSession.create(MODEL_URL, {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all"
      }).catch(error => {
        sessionPromise = null;
        throw error;
      });
    }
    return sessionPromise;
  }

  async function segment(sourceCanvas, onStatus) {
    const started = performance.now();
    const session = await load(onStatus);
    onStatus?.("AI membaca bentuk kerudung, pakaian, dan bagian tubuh…");

    const inputCanvas = document.createElement("canvas");
    inputCanvas.width = INPUT_SIZE;
    inputCanvas.height = INPUT_SIZE;
    const inputContext = inputCanvas.getContext("2d", { willReadFrequently: true });
    inputContext.imageSmoothingEnabled = true;
    inputContext.imageSmoothingQuality = "high";
    inputContext.drawImage(sourceCanvas, 0, 0, INPUT_SIZE, INPUT_SIZE);
    const pixels = inputContext.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE).data;
    const plane = INPUT_SIZE * INPUT_SIZE;
    const input = new Float32Array(3 * plane);
    const mean = [0.406, 0.456, 0.485];
    const std = [0.225, 0.224, 0.229];

    for (let i = 0, p = 0; i < plane; i++, p += 4) {
      input[i] = (pixels[p] / 255 - mean[0]) / std[0];
      input[plane + i] = (pixels[p + 1] / 255 - mean[1]) / std[1];
      input[plane * 2 + i] = (pixels[p + 2] / 255 - mean[2]) / std[2];
    }

    const ortTensor = new window.ort.Tensor("float32", input, [1, 3, INPUT_SIZE, INPUT_SIZE]);
    const inputName = session.inputNames[0] || "pixel_values";
    const outputName = session.outputNames.includes("logits") ? "logits" : session.outputNames[0];
    const result = await session.run({ [inputName]: ortTensor });
    const output = result[outputName];
    if (!output || !output.data || output.dims.length !== 4) {
      throw new Error("Format keluaran model AI tidak sesuai.");
    }
    const classes = output.dims[1];
    const height = output.dims[2];
    const width = output.dims[3];
    if (classes < 18 || height !== INPUT_SIZE || width !== INPUT_SIZE) {
      throw new Error("Ukuran keluaran model AI tidak dikenali.");
    }

    const logits = output.data;
    const labels = new Uint8Array(height * width);
    for (let p = 0; p < labels.length; p++) {
      let bestClass = 0;
      let bestScore = -Infinity;
      for (let c = 0; c < classes; c++) {
        const score = logits[c * labels.length + p];
        if (score > bestScore) {
          bestScore = score;
          bestClass = c;
        }
      }
      labels[p] = bestClass;
    }
    return { labels, width, height, elapsedMs: Math.round(performance.now() - started) };
  }

  return { segment };
})();
