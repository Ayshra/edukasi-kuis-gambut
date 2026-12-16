const CSV_FILE = "sabangau_sample.csv";

function parseCommaNumber(val) {
  if (val === undefined || val === null) return NaN;
  const cleaned = String(val)
    .replace(/"/g, "")
    .trim()
    .replace(",", ".");
  if (
    cleaned === "" ||
    cleaned.toLowerCase() === "nan" ||
    cleaned.toLowerCase() === "na" ||
    cleaned.toLowerCase() === "null"
  ) {
    return NaN;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function splitCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(text) {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  const headers = splitCSVLine(lines[0]).map((h) => h.replace(/"/g, "").trim());

  return lines.slice(1).map((line, idx) => {
    const parts = splitCSVLine(line);
    const row = {};
    headers.forEach((h, i) => {
      row[h] = parts[i] !== undefined ? parts[i].replace(/"/g, "").trim() : "";
    });

    const dayVal = parseCommaNumber(row["day-"] ?? row["day"] ?? parts[0]);
    const tempVal = parseCommaNumber(row["Temperature"] ?? parts[1]);
    const wtVal = parseCommaNumber(row["Water Table"] ?? parts[2]);
    const smVal = parseCommaNumber(row["Soil Moisture"] ?? parts[3]);
    const rfVal = parseCommaNumber(row["Rainfall"] ?? parts[4]);

    return {
      day: Number.isFinite(dayVal) ? dayVal : idx + 1,
      temp: tempVal,
      wt: wtVal,
      sm: smVal,
      rf: rfVal,
    };
  });
}

function imputeLinear(arr) {
  const out = [...arr];
  const n = out.length;
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(out[i])) {
      let prevIdx = i - 1;
      while (prevIdx >= 0 && Number.isNaN(out[prevIdx])) prevIdx--;
      let nextIdx = i + 1;
      while (nextIdx < n && Number.isNaN(out[nextIdx])) nextIdx++;

      if (prevIdx >= 0 && nextIdx < n) {
        const ratio = (i - prevIdx) / (nextIdx - prevIdx);
        out[i] = out[prevIdx] + ratio * (out[nextIdx] - out[prevIdx]);
      } else if (prevIdx >= 0) {
        out[i] = out[prevIdx];
      } else if (nextIdx < n) {
        out[i] = out[nextIdx];
      } else {
        out[i] = 0;
      }
    }
  }
  return out;
}

function imputeMovingAverage(arr, windowSize = 7) {
  const linFallback = imputeLinear(arr);
  const out = [...arr];
  for (let i = 0; i < out.length; i++) {
    if (Number.isNaN(out[i])) {
      const start = Math.max(0, i - windowSize);
      const validPrev = [];
      for (let j = start; j < i; j++) {
        if (!Number.isNaN(out[j])) validPrev.push(out[j]);
      }
      if (validPrev.length > 0) {
        out[i] = validPrev.reduce((a, b) => a + b, 0) / validPrev.length;
      } else {
        out[i] = linFallback[i];
      }
    }
  }
  return out;
}

function evaluateImputation(wtArr, seed = 42) {
  const validIndices = [];
  wtArr.forEach((v, idx) => {
    if (!Number.isNaN(v)) validIndices.push(idx);
  });

  let a = seed >>> 0;
  function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const shuffled = [...validIndices];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const hideCount = Math.max(1, Math.round(0.1 * validIndices.length));
  const hiddenSet = new Set(shuffled.slice(0, hideCount));

  const masked = wtArr.map((v, idx) => (hiddenSet.has(idx) ? NaN : v));
  const predLin = imputeLinear(masked);
  const predMA = imputeMovingAverage(masked, 7);

  function calcMetrics(predArr) {
    let sqErrSum = 0;
    let absPctErrSum = 0;
    let count = 0;
    hiddenSet.forEach((idx) => {
      const actual = wtArr[idx];
      const pred = predArr[idx];
      if (!Number.isNaN(actual) && actual !== 0) {
        const err = actual - pred;
        sqErrSum += err * err;
        absPctErrSum += Math.abs(err / actual) * 100;
        count++;
      }
    });
    return {
      rmse: Math.sqrt(sqErrSum / count),
      mape: absPctErrSum / count,
      count,
    };
  }

  return {
    hiddenCount: hideCount,
    linear: calcMetrics(predLin),
    ma7: calcMetrics(predMA),
  };
}

function projectLinearTrend(series, nLast = 14, h = 4) {
  const slice = series.slice(-nLast);
  const n = slice.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += slice[i];
    sumXY += i * slice[i];
    sumXX += i * i;
  }
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1);
  const intercept = (sumY - slope * sumX) / n;

  const forecasts = [];
  for (let step = 1; step <= h; step++) {
    forecasts.push(intercept + slope * (n - 1 + step));
  }
  return { slope, forecasts };
}

function classifyRisk(wt, sm, rf) {
  if (wt > -0.4 && sm >= 45) {
    return { label: "Rendah", action: "Jaga sekat kanal tetap terisi air dan pantau kondisi harian secara rutin." };
  }
  if (wt > -0.4 || (wt <= -0.4 && wt > -0.7 && sm >= 35 && rf > 0.01)) {
    return { label: "Sedang", action: "Tingkatkan patroli pagi/sore di lahan kering dan siapkan pompa air darurat." };
  }
  if (wt <= -0.7 && wt > -0.95 && sm >= 25) {
    return { label: "Tinggi", action: "Larang pembukaan lahan dengan api, cek titik panas, dan siagakan tim desa." };
  }
  return { label: "Ekstrem", action: "Aktifkan status siaga darurat kebakaran lahan, patroli intensif, dan laporkan segera ke posko/BPBD." };
}

function renderAll(rows) {
  const wtRaw = rows.map((r) => r.wt);
  const smRaw = rows.map((r) => r.sm);
  const rfRaw = rows.map((r) => r.rf);
  const tempRaw = rows.map((r) => r.temp);

  const wtLin = imputeLinear(wtRaw);
  const wtMA = imputeMovingAverage(wtRaw, 7);
  const smLin = imputeLinear(smRaw);
  const rfLin = imputeLinear(rfRaw);
  const tempLin = imputeLinear(tempRaw);

  const evalRes = evaluateImputation(wtRaw, 42);
  const bestMethod = evalRes.linear.rmse <= evalRes.ma7.rmse ? "Interpolasi Linier" : "Rata-Rata Bergerak (7 hari)";

  document.getElementById("eval-summary").innerHTML = `
    <div class="box">
      <h3>Evaluasi Imputasi Water Table (${evalRes.hiddenCount} titik disembunyikan ~10%)</h3>
      <p><strong>Interpolasi Linier:</strong> RMSE = ${evalRes.linear.rmse.toFixed(4)} m | MAPE = ${evalRes.linear.mape.toFixed(2)}%</p>
      <p><strong>Rata-Rata Bergerak (7 hari):</strong> RMSE = ${evalRes.ma7.rmse.toFixed(4)} m | MAPE = ${evalRes.ma7.mape.toFixed(2)}%</p>
      <p><strong>Metode lebih akurat pada uji ini:</strong> ${bestMethod}</p>
    </div>
    <div class="box">
      <h3>Titik Data Hilang Terdeteksi</h3>
      <p>Hari ke-114, 115, 116: Water Table, Soil Moisture & Rainfall kosong.</p>
      <p>Hari ke-145: Temperature kosong.</p>
    </div>
  `;

  if (typeof Chart !== "undefined") {
    const ctx = document.getElementById("wtChart").getContext("2d");
    new Chart(ctx, {
      type: "line",
      data: {
        labels: rows.map((r) => `Hari ${r.day}`),
        datasets: [
          {
            label: "Water Table Asli (m)",
            data: wtRaw,
            borderColor: "#1d4ed8",
            spanGaps: false,
            pointRadius: 2,
          },
          {
            label: "Hasil Imputasi Linier (m)",
            data: wtLin,
            borderColor: "#16a34a",
            borderDash: [5, 5],
            pointRadius: 0,
          },
          {
            label: "Hasil Rata-Rata Bergerak 7h (m)",
            data: wtMA,
            borderColor: "#d97706",
            borderDash: [2, 3],
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: "Muka Air Tanah (Water Table) Asli vs Imputasi (192 Hari)" },
        },
      },
    });
  }

  const sampleRows = rows.filter((r) => r.day <= 20 || [113, 114, 115, 116, 117, 144, 145, 146, 191, 192].includes(r.day));
  document.getElementById("data-table").innerHTML = `
    <thead>
      <tr>
        <th>Hari</th>
        <th>Suhu (°C)</th>
        <th>Water Table (m)</th>
        <th>Soil Moisture (%)</th>
        <th>Rainfall</th>
        <th>Status Data</th>
      </tr>
    </thead>
    <tbody>
      ${sampleRows
        .map((r) => {
          const isMissing = Number.isNaN(r.wt) || Number.isNaN(r.sm) || Number.isNaN(r.rf) || Number.isNaN(r.temp);
          return `<tr class="${isMissing ? "missing-row" : ""}">
            <td>${r.day}</td>
            <td>${Number.isNaN(r.temp) ? "Kosong (Imputasi: " + tempLin[r.day - 1].toFixed(1) + ")" : r.temp.toFixed(1)}</td>
            <td>${Number.isNaN(r.wt) ? "Kosong (Linier: " + wtLin[r.day - 1].toFixed(3) + ")" : r.wt.toFixed(3)}</td>
            <td>${Number.isNaN(r.sm) ? "Kosong (Linier: " + smLin[r.day - 1].toFixed(1) + ")" : r.sm.toFixed(1)}</td>
            <td>${Number.isNaN(r.rf) ? "Kosong (Linier: " + rfLin[r.day - 1].toFixed(4) + ")" : r.rf.toFixed(4)}</td>
            <td>${isMissing ? "Data Hilang" : "Terukur"}</td>
          </tr>`;
        })
        .join("")}
    </tbody>
  `;

  const proj = projectLinearTrend(wtLin, 14, 4);
  const lastSm = smLin[smLin.length - 1];
  const lastRf = rfLin[rfLin.length - 1];

  document.getElementById("projection-box").innerHTML = `
    <h3>Proyeksi Muka Air Tanah h=4 Langkah ke Depan (Regresi Linier 14 Hari Terakhir)</h3>
    <p>Kemiringan tren (slope): <strong>${proj.slope.toFixed(5)} m/hari</strong>. Ambang kritis regulasi: <strong>-0,400 m</strong>.</p>
    <ul>
      ${proj.forecasts
        .map((val, idx) => {
          const risk = classifyRisk(val, lastSm, lastRf);
          return `<li>Langkah +${idx + 1} (Hari ${192 + idx + 1}): <strong>${val.toFixed(3)} m</strong> → Kelas Risiko: <strong>${risk.label}</strong></li>`;
        })
        .join("")}
    </ul>
  `;

  document.getElementById("risk-rules").innerHTML = `
    <h3>Aturan Klasifikasi 4 Kelas Risiko & Tindakan</h3>
    <ul>
      <li><strong>Rendah:</strong> WT > -0,4 m dan Soil Moisture ≥ 45% — ${classifyRisk(-0.2, 50, 0.02).action}</li>
      <li><strong>Sedang:</strong> WT > -0,4 m (kondisi lain) atau (-0,7 < WT ≤ -0,4 m, SM ≥ 35%, Rf > 0,01) — ${classifyRisk(-0.5, 40, 0.02).action}</li>
      <li><strong>Tinggi:</strong> -0,95 < WT ≤ -0,7 m dan Soil Moisture ≥ 25% — ${classifyRisk(-0.8, 30, 0).action}</li>
      <li><strong>Ekstrem:</strong> WT ≤ -0,95 m atau Soil Moisture < 25% — ${classifyRisk(-1.04, 20, 0).action}</li>
    </ul>
  `;

  const belowCritCount = wtLin.filter((v) => v <= -0.4).length;
  document.getElementById("edu-cards").innerHTML = `
    <div class="box">
      <h3>Mengapa Muka Air Tanah Penting?</h3>
      <p>Gambut yang kering (muka air tanah lebih dalam dari -0,4 m) mudah terbakar dan apinya bisa menjalar di bawah permukaan tanah. Pada dataset 192 hari ini, tercatat ${belowCritCount} hari berada pada atau di bawah batas -0,4 m.</p>
    </div>
    <div class="box">
      <h3>Apa yang Bisa Dilakukan Warga?</h3>
      <p>Hindari membakar sampah atau membuka lahan dengan api saat musim kering, jaga sekat kanal tetap berair, dan segera laporkan asap atau titik panas ke perangkat desa/petugas.</p>
    </div>
  `;

  const questions = [
    {
      q: "1. Berapa ambang muka air tanah kritis yang menjadi acuan pengelolaan gambut?",
      opts: ["-0,4 meter", "+2,0 meter", "0,0 meter"],
      ans: 0,
      exp: "Ambang kritis muka air tanah yang digunakan sebagai acuan adalah -0,4 meter.",
    },
    {
      q: "2. Apa risiko utama jika muka air tanah gambut semakin dalam (misalnya di bawah -0,95 m) saat kemarau?",
      opts: ["Lahan gambut makin kering dan risiko kebakaran meningkat", "Tanah gambut langsung berubah menjadi batu", "Curah hujan otomatis menjadi tinggi"],
      ans: 0,
      exp: "Lapisan gambut yang mengering lebih mudah terbakar dan sulit dipadamkan.",
    },
    {
      q: "3. Tindakan pencegahan apa yang paling tepat dilakukan warga saat risiko tinggi/ekstrem?",
      opts: ["Membakar sisa ranting di kebun", "Tidak membakar lahan, menjaga air kanal, dan melapor jika ada asap", "Mengeringkan saluran air gambut"],
      ans: 1,
      exp: "Pencegahan utama di tingkat warga adalah tidak membakar lahan, menjaga kebasahan, dan melapor dini.",
    },
  ];

  document.getElementById("quiz-box").innerHTML = `
    <h3>Kuis Singkat Penyuluhan Warga</h3>
    <form id="quiz-form">
      ${questions
        .map(
          (item, qIdx) => `
        <div class="q-block">
          <p><strong>${item.q}</strong></p>
          ${item.opts
            .map(
              (opt, oIdx) => `
            <label><input type="radio" name="q${qIdx}" value="${oIdx}" /> ${opt}</label><br/>
          `
            )
            .join("")}
        </div>
      `
        )
        .join("")}
      <button type="submit">Cek Jawaban Kuis</button>
    </form>
    <div id="quiz-result"></div>
  `;

  document.getElementById("quiz-form").addEventListener("submit", (e) => {
    e.preventDefault();
    let score = 0;
    const details = questions.map((item, idx) => {
      const chosen = document.querySelector(`input[name="q${idx}"]:checked`);
      const val = chosen ? Number(chosen.value) : -1;
      const correct = val === item.ans;
      if (correct) score++;
      return `<li>Soal ${idx + 1}: <strong>${correct ? "Benar" : "Kurang tepat"}</strong> — ${item.exp}</li>`;
    });
    document.getElementById("quiz-result").innerHTML = `
      <p><strong>Skor Anda: ${score} / ${questions.length}</strong></p>
      <ul>${details.join("")}</ul>
    `;
  });

  document.getElementById("methodology-text").innerHTML = `
    <p>
      Aplikasi web statis ini disusun untuk memenuhi UAS Sistem Informasi Kehutanan dengan konsep Kuis dan Edukasi Gambut bagi masyarakat desa menggunakan dataset bersama 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah (variabel suhu permukaan, muka air tanah, kelembapan tanah, dan curah hujan). Seluruh pengolahan data dilakukan langsung di peramban pengguna menggunakan JavaScript tanpa server backend maupun basis data.
    </p>
    <p>
      Untuk mengatasi kekosongan data sensor pada beberapa hari (seperti hari ke-114 hingga 116 serta hari ke-145), diterapkan imputasi linier dan rata-rata bergerak 7 hari, lalu dievaluasi melalui penyembunyian acak sekitar 10% data valid menggunakan metrik RMSE dan MAPE. Proyeksi muka air tanah empat langkah ke depan (h=4) dihitung dengan regresi linier sederhana dari 14 pengamatan terakhir, sedangkan klasifikasi empat kelas risiko (Rendah, Sedang, Tinggi, Ekstrem) disusun secara transparan berbasis ambang kritis muka air tanah -0,4 meter serta kelembapan tanah dan curah hujan.
    </p>
    <p>
      Keterbatasan aplikasi meliputi penggunaan dataset sampel 192 hari, model statistik sederhana dibanding model penuh pada pustaka peatfr/peatfr-web atau pfrsim, serta asumsi hubungan linier jangka pendek. Aplikasi ini bersifat edukatif dan bukan alat peringatan dini resmi.
    </p>
  `;
}

fetch(CSV_FILE)
  .then((res) => {
    if (!res.ok) throw new Error("Gagal memuat " + CSV_FILE);
    return res.text();
  })
  .then((text) => renderAll(parseCSV(text)))
  .catch((err) => {
    document.getElementById("eval-summary").innerHTML = `<p style="color:#b91c1c;">Error: ${err.message}. Pastikan sabangau_sample.csv ada di folder yang sama.</p>`;
  });
