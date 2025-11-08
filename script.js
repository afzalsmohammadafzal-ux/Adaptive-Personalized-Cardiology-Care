// Wait for the DOM to load before running the script
document.addEventListener("DOMContentLoaded", () => {

    // --- 1. GET DOM ELEMENTS ---
    const heartRateEl = document.getElementById('heart-rate');
    const bloodPressureEl = document.getElementById('blood-pressure');
    const spo2El = document.getElementById('spo2');
    const statusEl = document.getElementById('patient-status');
    const riskEl = document.getElementById('risk-level');
    const recommendationEl = document.getElementById('recommendation');
    const eventLogEl = document.getElementById('event-log');
    const chartCtx = document.getElementById('ecgChart').getContext('2d');

    // --- NEW: STATIC DATASET (20 Timesteps) ---
    const dataPoints = [
        // Stable phase (Normal Vitals)
        { hr: 75, sys: 120, dia: 80, spo2: 98 },
        { hr: 78, sys: 122, dia: 81, spo2: 97 },
        { hr: 73, sys: 118, dia: 79, spo2: 98 },
        { hr: 81, sys: 125, dia: 83, spo2: 96 },
        { hr: 76, sys: 120, dia: 80, spo2: 98 },
        { hr: 74, sys: 119, dia: 78, spo2: 97 },
        { hr: 80, sys: 121, dia: 82, spo2: 97 },
        { hr: 77, sys: 123, dia: 80, spo2: 98 },
        { hr: 79, sys: 124, dia: 82, spo2: 98 },
        // Pre-Warning Spike (HR > 100)
        { hr: 105, sys: 135, dia: 88, spo2: 96 }, // 'Warning' State Trigger
        // Quick recovery
        { hr: 85, sys: 125, dia: 85, spo2: 97 },
        { hr: 81, sys: 122, dia: 81, spo2: 98 },
        { hr: 76, sys: 120, dia: 80, spo2: 98 },
        // Critical Phase (HR > 120 & Low SpO2)
        { hr: 128, sys: 150, dia: 95, spo2: 95 }, // 'Critical' State Trigger (High HR)
        { hr: 135, sys: 155, dia: 98, spo2: 94 }, // 'Critical' State Trigger (High HR)
        { hr: 122, sys: 145, dia: 92, spo2: 91 }, // 'Critical' State Trigger (Low SpO2 < 92)
        { hr: 118, sys: 140, dia: 90, spo2: 93 }, // Returning to 'Warning'
        // Post-Event Stabilization
        { hr: 95, sys: 130, dia: 85, spo2: 96 },
        { hr: 88, sys: 128, dia: 84, spo2: 97 },
        { hr: 77, sys: 120, dia: 80, spo2: 98 }
    ];

    let dataIndex = 0; // Index to track which data point to use next

    // --- 2. CHART.JS SETUP ---
    const chart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Heart Rate (bpm)',
                data: [],
                borderColor: '#dc3545',
                borderWidth: 2,
                fill: false,
                tension: 0.4
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: false,
                    suggestedMin: 50,
                    suggestedMax: 130
                },
                x: {
                    ticks: {
                        display: false
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    // --- 3. SIMULATION FUNCTIONS ---

    /**
     * SIMULATES SENSOR DATA using a predefined dataset.
     * This function now simply reads the next value from the dataPoints array.
     */
    function simulateVitals() {
        // If we've run out of data, loop back to the beginning for continuous display
        if (dataIndex >= dataPoints.length) {
            dataIndex = 0; // Restart dataset
            addLogEntry("Data cycle complete. Restarting dataset from stable phase.", "info");
        }

        const data = dataPoints[dataIndex];
        dataIndex++; // Move to the next data point

        // Add a log entry for the key events only (to keep the log clean)
        if (data.hr > 120 || data.spo2 < 92) {
            addLogEntry(`CRITICAL: HR=${data.hr} and SpO2=${data.spo2} detected.`, "critical");
        } else if (data.hr > 100) {
            addLogEntry(`WARNING: Elevated HR=${data.hr} detected.`, "warning");
        }

        return {
            heartRate: data.hr,
            systolic: data.sys,
            diastolic: data.dia,
            spo2: data.spo2
        };
    }

    /**
     * SIMULATES AI PREDICTION (Objective 4)
     * This logic remains the same, reacting to the fixed data.
     */
    function getAIPrediction(vitals) {
        let status = 'Stable';
        let risk = 'Low';
        let recommendation = 'Continue routine monitoring.';
        let statusClass = 'status-stable';
        let riskClass = 'risk-low';

        if (vitals.heartRate > 120) {
            status = 'Critical';
            risk = 'High';
            recommendation = 'Potential tachycardia. Alert physician immediately. Suggest check for atrial fibrillation.';
            statusClass = 'status-critical';
            riskClass = 'risk-high';
        } else if (vitals.heartRate > 100) {
            status = 'Warning';
            risk = 'Medium';
            recommendation = 'Elevated heart rate. Monitor patient closely for other symptoms.';
            statusClass = 'status-warning';
            riskClass = 'risk-medium';
        } else if (vitals.spo2 < 92) {
            status = 'Critical';
            risk = 'High';
            recommendation = 'Low oxygen saturation (hypoxemia). Administer oxygen and check airway.';
            statusClass = 'status-critical';
            riskClass = 'risk-high';
        }

        return { status, risk, recommendation, statusClass, riskClass };
    }

    /**
     * Helper function to add a message to the event log
     */
    function addLogEntry(message, level = 'info') {
        const li = document.createElement('li');
        const time = new Date().toLocaleTimeString();
        li.textContent = `[${time}] ${message}`;
        li.className = level;

        eventLogEl.prepend(li);

        if (eventLogEl.children.length > 20) {
            eventLogEl.removeChild(eventLogEl.lastChild);
        }
    }

    /**
     * MAIN UPDATE FUNCTION (Objective 3: Adaptive/Continuous)
     */
    function updateDashboard() {
        // 1. Get next data point from the static dataset
        const vitals = simulateVitals();

        // 2. Get new "AI" prediction
        const prediction = getAIPrediction(vitals);

        // 3. Update the Vitals card
        heartRateEl.textContent = vitals.heartRate;
        bloodPressureEl.textContent = `${vitals.systolic}/${vitals.diastolic}`;
        spo2El.textContent = vitals.spo2;

        // 4. Update the AI Prediction card
        statusEl.textContent = prediction.status;
        statusEl.className = `prediction-value status ${prediction.statusClass}`;
        riskEl.textContent = prediction.risk;
        riskEl.className = `prediction-value risk ${prediction.riskClass}`;
        recommendationEl.textContent = prediction.recommendation;

        // 5. Update the chart
        const now = new Date().toLocaleTimeString();
        chart.data.labels.push(now);
        chart.data.datasets[0].data.push(vitals.heartRate);

        if (chart.data.labels.length > 30) {
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
        }
        chart.update();
    }

    // --- 4. START THE SIMULATION ---
    // Run the update function every 2000ms (2 seconds)
    setInterval(updateDashboard, 2000);

    // Run it once immediately on load
    addLogEntry("System online. Monitoring patient using static dataset.");
    updateDashboard();
});