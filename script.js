// TEMA YÖNETİMİ
const themeBtn = document.getElementById('themeToggle');
const body = document.body;

// İkonlar 
const moonIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
const sunIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;

themeBtn.addEventListener('click', () => {
    body.classList.toggle('light-mode');
    
    if (body.classList.contains('light-mode')) {
        themeBtn.innerHTML = sunIcon;
    } else {
        themeBtn.innerHTML = moonIcon;
    }
    document.getElementById('calculateBtn').click();
});

// MOD DEĞİŞİMİ
function toggleMode() {
    const mode = document.getElementById('calcMode').value;
    const freqGroup = document.getElementById('freqInputGroup');
    const resGroup = document.getElementById('resInputGroup');

    if (mode === 'findR') {
        freqGroup.style.display = 'block';
        resGroup.style.display = 'none';
    } else {
        freqGroup.style.display = 'none';
        resGroup.style.display = 'block';
    }
}

// HESAPLAMA BUTONU
document.getElementById('calculateBtn').addEventListener('click', function() {
    const mode = document.getElementById('calcMode').value;
    const filterType = document.getElementById('filterType').value;
    const capInput = document.getElementById('capValue').value;
    const cVal = parseCapacitance(capInput);

    if (cVal === null) {
        alert("Lütfen geçerli bir kapasitör değeri girin (Örn: 10nF).");
        return;
    }

    let calculatedFreq, calculatedRes;

    // Direnç Bulma Modu
    if (mode === 'findR') {
        const freqVal = parseFloat(document.getElementById('frequency').value);
        const freqUnit = parseFloat(document.getElementById('unit').value);
        
        if (isNaN(freqVal)) { alert("Frekans giriniz."); return; }

        calculatedFreq = freqVal * freqUnit;
        calculatedRes = 1 / (2 * Math.PI * calculatedFreq * cVal);
    } 
    // Frekans Bulma Modu
    else {
        const resVal = parseFloat(document.getElementById('resistorInput').value);
        const resUnit = parseFloat(document.getElementById('resUnit').value);

        if (isNaN(resVal)) { alert("Direnç giriniz."); return; }

        const rTotal = resVal * resUnit;
        calculatedRes = rTotal;
        calculatedFreq = 1 / (2 * Math.PI * rTotal * cVal);
    }

    // Band-Pass için Direnç Ayarları
    let r1 = calculatedRes;
    let r2 = 0;

    if (filterType === 'bp') {
        if (mode === 'findF') {
            r2 = calculatedRes;
        } else {
            const f_low = calculatedFreq / 2;
            const f_high = calculatedFreq * 2;
            r1 = 1 / (2 * Math.PI * f_low * cVal);
            r2 = 1 / (2 * Math.PI * f_high * cVal);
        }
    }

    updateSchematic(filterType, r1, r2, capInput);
    updateChart(calculatedFreq, filterType);

    // Sonuç Başlığını Güncelle
    const resultText = calculatedFreq < 1000 
        ? calculatedFreq.toFixed(1) + " Hz" 
        : (calculatedFreq/1000).toFixed(2) + " kHz";
        
    const outputTitle = document.querySelector('.graph-output h3');
    if(mode === 'findF') {
        outputTitle.innerText = `FREQUENCY RESPONSE (Cutoff: ${resultText})`;
    } else {
        outputTitle.innerText = `FREQUENCY RESPONSE`;
    }
});

// KAPASİTÖR DEĞERİ PARSE ETME
function parseCapacitance(input) {
    const units = { 'p': 1e-12, 'n': 1e-9, 'u': 1e-6, 'm': 1e-3 };
    const match = input.match(/^(\d+\.?\d*)([pnµum]?)[fF]?$/);
    
    if (!match) return null;
    
    const value = parseFloat(match[1]);
    const unitPrefix = match[2] === 'µ' ? 'u' : match[2];
    
    return unitPrefix ? value * units[unitPrefix] : value;
}

// DEVRE ŞEMASI GÜNCELLEME 
function updateSchematic(type, r1Val, r2Val, cValInput) {
    const schematicDiv = document.getElementById('schematic');
    
    // RENK AYARLARI
    const isLight = document.body.classList.contains('light-mode');
    const sColor = isLight ? "#1a1d21" : "#ffffff"; // Stroke Rengi
    const tColor = isLight ? "#1a1d21" : "#ffffff"; // Text Rengi

    const formatR = (r) => r < 1000 ? r.toFixed(1) + " Ω" : (r / 1000).toFixed(1) + " kΩ";
    
    let r1Text = formatR(r1Val);
    let r2Text = r2Val ? formatR(r2Val) : "";

    // Zigzag Yolları
    const resistorPathH = "M 50 60 L 55 45 L 65 75 L 75 45 L 85 75 L 95 45 L 105 75 L 110 60";
    const resistorPathV = "M 170 60 L 170 70 L 155 75 L 185 85 L 155 95 L 185 105 L 170 110 L 170 115";

    // BandPass için ek zigzaglar
    const drawResistorH = (x, y) => `<path d="M ${x} ${y} l 5 -15 l 10 30 l 10 -30 l 10 30 l 10 -30 l 10 30 l 5 -15" stroke="${sColor}" stroke-width="2" fill="none"/>`;
    const drawResistorV = (x, y) => `<path d="M ${x} ${y} l 0 10 l -15 5 l 30 10 l -30 10 l 30 10 l -15 5 l 0 10" stroke="${sColor}" stroke-width="2" fill="none"/>`;

    let svgContent = "";

    if (type === 'lp') {
        svgContent = `
            <path d="M 10 60 H 50" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="${resistorPathH}" stroke="${sColor}" stroke-width="2" fill="none"/>
            <text x="80" y="35" fill="${tColor}" font-size="12" text-anchor="middle">R = ${r1Text}</text>
            
            <path d="M 110 60 H 220" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 170 60 V 90" stroke="#00a8ff" stroke-width="2" fill="none"/>
            
            <path d="M 150 90 H 190" stroke="${sColor}" stroke-width="3" fill="none"/>
            <path d="M 150 98 H 190" stroke="${sColor}" stroke-width="3" fill="none"/>
            <text x="200" y="98" fill="${tColor}" font-size="12">C = ${cValInput}</text>
            
            <path d="M 170 98 V 125" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 160 125 H 180 M 165 129 H 175" stroke="#9da5b1" stroke-width="2"/>
            
            <text x="10" y="50" fill="#9da5b1" font-size="10">Vin</text>
            <text x="220" y="50" fill="#9da5b1" font-size="10">Vout</text>
        `;
    } else if (type === 'hp') {
        svgContent = `
            <path d="M 10 60 H 75" stroke="#00a8ff" stroke-width="2" fill="none"/>
            
            <path d="M 75 40 V 80" stroke="${sColor}" stroke-width="3" fill="none"/>
            <path d="M 83 40 V 80" stroke="${sColor}" stroke-width="3" fill="none"/>
            <text x="80" y="30" fill="${tColor}" font-size="12" text-anchor="middle">C = ${cValInput}</text>
            
            <path d="M 83 60 H 220" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 170 60 V 60" stroke="#00a8ff" stroke-width="2" fill="none"/>
            
            <path d="${resistorPathV}" stroke="${sColor}" stroke-width="2" fill="none"/>
            <text x="200" y="90" fill="${tColor}" font-size="12">R = ${r1Text}</text>
            
            <path d="M 160 120 H 180 M 165 124 H 175" stroke="#9da5b1" stroke-width="2"/>
            
            <text x="10" y="50" fill="#9da5b1" font-size="10">Vin</text>
            <text x="220" y="50" fill="#9da5b1" font-size="10">Vout</text>
        `;
    } else if (type === 'bp') {
        svgContent = `
            <path d="M 10 60 H 40" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 40 40 V 80 M 48 40 V 80" stroke="${sColor}" stroke-width="3" fill="none"/>
            <text x="44" y="30" fill="${tColor}" font-size="10" text-anchor="middle">C</text>
            
            <path d="M 48 60 H 100" stroke="#00a8ff" stroke-width="2" fill="none"/>
            ${drawResistorV(100, 60)}
            <text x="125" y="90" fill="${tColor}" font-size="10">R1=${r1Text}</text>
            <path d="M 90 120 H 110 M 95 124 H 105" stroke="#9da5b1" stroke-width="2"/>

            <path d="M 100 60 H 130" stroke="#00a8ff" stroke-width="2" fill="none"/>
            ${drawResistorH(130, 60)}
            <text x="160" y="35" fill="${tColor}" font-size="10" text-anchor="middle">R2=${r2Text}</text>

            <path d="M 190 60 H 230" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 210 60 V 90" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 190 90 H 230 M 190 98 H 230" stroke="${sColor}" stroke-width="3" fill="none"/>
            <text x="235" y="90" fill="${tColor}" font-size="10">C</text>
            
            <path d="M 210 98 V 125" stroke="#00a8ff" stroke-width="2" fill="none"/>
            <path d="M 200 125 H 220 M 205 129 H 215" stroke="#9da5b1" stroke-width="2"/>
            
            <text x="10" y="50" fill="#9da5b1" font-size="10">Vin</text>
            <text x="230" y="50" fill="#9da5b1" font-size="10">Vout</text>
        `;
    }

    const svgWrapper = `<svg width="250" height="150" viewBox="0 0 250 150">${svgContent}</svg>`;
    schematicDiv.innerHTML = svgWrapper;
}

// GRAFİK GÜNCELLEME
let filterChart;

function updateChart(fc, type) {
    const ctx = document.getElementById('responseChart').getContext('2d');
    
    // Tema rengi
    const isLight = document.body.classList.contains('light-mode');
    const tickColor = isLight ? '#57606a' : '#9da5b1';

    const labels = [];
    const data = [];
    // Grafik aralığı
    const startFreq = fc / 50; 
    const endFreq = fc * 50;

    for (let i = 0; i <= 100; i++) {
        let f = startFreq * Math.pow(endFreq / startFreq, i / 100);
        labels.push(f < 1000 ? f.toFixed(0) : (f/1000).toFixed(1) + 'k');
        
        let gain;
        if (type === 'lp') {
            gain = 1 / Math.sqrt(1 + Math.pow(f / fc, 2));
        } else if (type === 'hp') {
            gain = (f / fc) / Math.sqrt(1 + Math.pow(f / fc, 2));
        } else if (type === 'bp') {
            const f_low = fc / 2;
            const f_high = fc * 2;
            const gainHP = (f / f_low) / Math.sqrt(1 + Math.pow(f / f_low, 2));
            const gainLP = 1 / Math.sqrt(1 + Math.pow(f / f_high, 2));
            gain = gainHP * gainLP;
        }
        data.push(20 * Math.log10(gain));
    }

    if (filterChart) {
        filterChart.destroy();
    }

    filterChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Gain (dB)',
                data: data,
                borderColor: '#00a8ff',
                backgroundColor: 'rgba(0, 168, 255, 0.1)',
                borderWidth: 2,
                pointRadius: 0,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: { display: true, text: 'Frekans (Hz)', color: tickColor },
                    ticks: { color: tickColor, maxTicksLimit: 10 }
                },
                y: {
                    title: { display: true, text: 'Kazanç (dB)', color: tickColor },
                    ticks: { color: tickColor },
                    min: -60, 
                    max: 5
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}