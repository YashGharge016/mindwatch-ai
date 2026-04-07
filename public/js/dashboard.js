import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { collection, addDoc, serverTimestamp, query, where, orderBy, getDocs, limit } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// DOM Elements
const userNameEl = document.getElementById('userName');
const userEmailEl = document.getElementById('userEmail');
const userAvatarEl = document.getElementById('userAvatar');
const logoutBtn = document.getElementById('logoutBtn');

const textInput = document.getElementById('textInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const resultsArea = document.getElementById('resultsArea');
const riskAlertBanner = document.getElementById('riskAlertBanner');

let currentUser = null;
let radarChart = null;
let currentAnalysisData = null;
let userHistoryContext = [];

const downloadReportBtn = document.getElementById('downloadReportBtn');

// Auth State Check
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        userNameEl.textContent = user.displayName || 'Anonymous User';
        userEmailEl.textContent = user.email;
        userAvatarEl.textContent = (user.displayName || user.email || 'U').charAt(0).toUpperCase();
        loadHistory();
    } else {
        // Uncomment in production to restrict access
        // window.location.href = '/';
        console.warn('User not authenticated - functions will fail if firestore rules are secure');
    }
});

// Logout
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
            window.location.href = '/';
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    });
}

// Analysis Logic
if (analyzeBtn) {
    analyzeBtn.addEventListener('click', async () => {
        const text = textInput.value.trim();
        if (!text) return;

        // UI State: Loading
        analyzeBtn.disabled = true;
        loadingIndicator.classList.remove('hidden');
        resultsArea.classList.add('hidden');
        riskAlertBanner.classList.add('hidden');

        try {
            // Read Demographic
            const demographic = document.getElementById('userDemographic')?.value || 'Not Specified';

            // Send to our Node.js Backend API
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    text: text, 
                    demographic: demographic,
                    pastHistory: userHistoryContext 
                })
            });

            if (!response.ok) {
                throw new Error('Analysis failed');
            }

            const data = await response.json();
            
            // Save result to Firestore
            if (currentUser && db) { 
               // Check if db config is valid before writing
               try {
                    await addDoc(collection(db, "analyses"), {
                        userId: currentUser.uid,
                        text: text,
                        result: data,
                        timestamp: serverTimestamp()
                    });
               } catch (e) {
                   console.error("Firestore save skipped/failed. Ensure config is valid:", e);
               }
            }

            // Render Results
            renderResults(data);

        } catch (error) {
            console.error(error);
            alert("Error analyzing text. Is the backend server running?");
        } finally {
            analyzeBtn.disabled = false;
            loadingIndicator.classList.add('hidden');
        }
    });
}

function renderResults(data) {
    document.getElementById('scoreValue').textContent = data.risk_score;
    document.getElementById('emotionValue').textContent = data.primary_emotion;
    
    const scoreFill = document.getElementById('scoreFill');
    scoreFill.style.width = `${data.risk_score}%`;
    
    // Change color based on severity
    if (data.risk_score > 70) {
        scoreFill.style.background = 'var(--danger)';
        riskAlertBanner.classList.remove('hidden');
    } else if (data.risk_score > 40) {
        scoreFill.style.background = 'var(--warning)';
    } else {
        scoreFill.style.background = 'var(--success)';
    }

    // Populate Lists
    const insightsList = document.getElementById('insightsList');
    insightsList.innerHTML = '';
    data.insights.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item;
        insightsList.appendChild(li);
    });

    const recList = document.getElementById('recommendationsList');
    recList.innerHTML = '';
    data.recommendations.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item;
        recList.appendChild(li);
    });

    renderChart(data);
    resultsArea.classList.remove('hidden');
    
    // Enable download button
    currentAnalysisData = data;
    if (downloadReportBtn) {
        downloadReportBtn.disabled = false;
        downloadReportBtn.classList.remove('btn-outline');
        downloadReportBtn.classList.add('btn-primary');
    }
}

function renderChart(data) {
    const ctx = document.getElementById('riskChart').getContext('2d');
    
    const chartData = {
        labels: ['Anxiety probability', 'Depression probability', 'Stress Level', 'Overall Risk'],
        datasets: [{
            label: 'Risk Assessment',
            data: [
                data.anxiety_probability, 
                data.depression_probability, 
                data.stress_level, 
                data.risk_score
            ],
            fill: true,
            backgroundColor: 'rgba(99, 102, 241, 0.2)',
            borderColor: 'rgb(99, 102, 241)',
            pointBackgroundColor: 'rgb(99, 102, 241)',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: 'rgb(99, 102, 241)'
        }]
    };

    const config = {
        type: 'radar',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    pointLabels: { color: '#94a3b8', font: { size: 12 } },
                    ticks: {
                        display: false,
                        min: 0,
                        max: 100
                    }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    };

    if (radarChart) {
        radarChart.destroy();
    }
    radarChart = new Chart(ctx, config);
}

const historyContainer = document.getElementById('historyContainer');
const pageTitle = document.getElementById('pageTitle');

// Function to load previous history 
async function loadHistory() {
    if (!currentUser) return;
    
    // Safety check if db isn't fully initialized with proper project data
    if (!db) {
        historyContainer.innerHTML = '<p style="color:var(--text-secondary); padding:1rem;">History unavailable. Please verify Firebase Firestore configuration.</p>';
        return;
    }

    try {
        const q = query(
            collection(db, "analyses"), 
            where("userId", "==", currentUser.uid)
        );
        
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            historyContainer.innerHTML = '<p style="color:var(--text-secondary); padding:1rem;">You have no past analyses yet. Run an analysis on the overview page to see it here!</p>';
            return;
        }

        historyContainer.innerHTML = ''; // clear loading state
        userHistoryContext = []; // Reset context memory
        
        // Sort client-side to bypass Firebase composite index requirements
        let docsArray = [];
        querySnapshot.forEach(doc => docsArray.push(doc.data()));
        docsArray.sort((a, b) => b.timestamp - a.timestamp);
        
        // Limit to 10
        docsArray.slice(0, 10).forEach((data, index) => {
            // Store top 3 for context memory prompt enhancement
            if (index < 3) {
                userHistoryContext.push({ text: data.text, risk: data.result.risk_score });
            }

            const dateStr = data.timestamp ? data.timestamp.toDate().toLocaleString() : 'Unknown Date';
            const riskColor = data.result.risk_score > 70 ? 'var(--danger)' : (data.result.risk_score > 40 ? 'var(--warning)' : 'var(--success)');
            
            const itemHTML = `
                <div class="history-item">
                    <div style="flex:1; padding-right:2rem;">
                        <div class="history-date"><i class="fa-regular fa-calendar"></i> ${dateStr}</div>
                        <div class="history-text">"${data.text}"</div>
                        <div style="margin-top:0.5rem; color:var(--accent); font-size:0.85rem;">Emotion: ${data.result.primary_emotion}</div>
                    </div>
                    <div class="history-score" style="color: ${riskColor}; border: 1px solid ${riskColor};">
                        ${data.result.risk_score}
                    </div>
                </div>
            `;
            historyContainer.innerHTML += itemHTML;
        });
        
    } catch (e) {
        console.error("Error fetching history:", e);
        historyContainer.innerHTML = '<p style="color:var(--danger); padding:1rem;">Error loading history. Firebase rules may block access, or indexes are building.</p>';
    }
}

// Download Report Logic
if (downloadReportBtn) {
    downloadReportBtn.addEventListener('click', () => {
        if (!currentAnalysisData) return;
        
        const reportContent = `
MINDWATCH AI - MENTAL HEALTH REPORT
-----------------------------------
Date: ${new Date().toLocaleString()}

RISK ASSESSMENT:
Overall Risk Score: ${currentAnalysisData.risk_score} / 100
Anxiety Probability: ${currentAnalysisData.anxiety_probability}%
Depression Probability: ${currentAnalysisData.depression_probability}%
Stress Level: ${currentAnalysisData.stress_level}%
Primary Emotion: ${currentAnalysisData.primary_emotion}

INSIGHTS:
${currentAnalysisData.insights.map(i => '- ' + i).join('\n')}

RECOMMENDATIONS:
${currentAnalysisData.recommendations.map(r => '- ' + r).join('\n')}

-----------------------------------
Disclaimer: This is AI-generated and not professional medical advice.
        `.trim();
        
        const blob = new Blob([reportContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `MindWatch_Report_${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });
}

// Sidebar Navigation Links functionality
const sideOverview = document.getElementById('sideOverview');
const sideAnalyze = document.getElementById('sideAnalyze');
const sideHistory = document.getElementById('sideHistory');
const sideTools = document.getElementById('sideTools');
const sideAlerts = document.getElementById('sideAlerts');
const sideSettings = document.getElementById('sideSettings');

const views = {
    'Overview': document.getElementById('viewOverview'),
    'History': document.getElementById('viewHistory'),
    'Tools': document.getElementById('viewTools'),
    'Alerts': document.getElementById('viewAlerts'),
    'Settings': document.getElementById('viewSettings')
};

function switchView(targetName) {
    // Hide all
    Object.values(views).forEach(v => { if (v) v.classList.add('hidden'); });
    // Remove active from navs
    document.querySelectorAll('.sidebar-nav li').forEach(li => li.classList.remove('active'));
    
    // Show target
    if (views[targetName]) {
        views[targetName].classList.remove('hidden');
        if(pageTitle) pageTitle.textContent = targetName;
    }
}

if(sideOverview) sideOverview.addEventListener('click', (e) => { 
    e.preventDefault(); 
    sideOverview.parentElement.classList.add('active');
    switchView('Overview'); 
});
if(sideAnalyze) sideAnalyze.addEventListener('click', (e) => { 
    e.preventDefault(); 
    sideAnalyze.parentElement.classList.add('active');
    switchView('Overview'); 
    textInput.focus(); 
});
if(sideHistory) sideHistory.addEventListener('click', (e) => { 
    e.preventDefault(); 
    sideHistory.parentElement.classList.add('active');
    switchView('History'); 
});
if(sideTools) sideTools.addEventListener('click', (e) => { 
    e.preventDefault(); 
    sideTools.parentElement.classList.add('active');
    switchView('Tools'); 
    startBreathingAnimation();
});
if(sideAlerts) sideAlerts.addEventListener('click', (e) => { 
    e.preventDefault(); 
    sideAlerts.parentElement.classList.add('active');
    switchView('Alerts'); 
});
if(sideSettings) sideSettings.addEventListener('click', (e) => { 
    e.preventDefault(); 
    sideSettings.parentElement.classList.add('active');
    switchView('Settings'); 
    if(currentUser) document.getElementById('settingsName').value = currentUser.displayName || '';
});

// Breathing Animation Logic
let breathInterval;
function startBreathingAnimation() {
    const breathText = document.getElementById('breathText');
    if (!breathText) return;
    
    clearInterval(breathInterval);
    
    // 8 second total cycle (matches CSS): 3s breathe in, 1s hold, 4s breathe out
    const cycle = () => {
        breathText.textContent = "Breathe In...";
        setTimeout(() => breathText.textContent = "Hold...", 3200);
        setTimeout(() => breathText.textContent = "Breathe Out...", 4500);
    };
    
    cycle();
    breathInterval = setInterval(cycle, 8000);
}

// Settings & Alerts Interactivity Mock
document.getElementById('saveAlertsBtn')?.addEventListener('click', () => {
    alert("Alert preferences saved successfully!");
});
document.getElementById('settingsForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    alert("Profile updated successfully!");
});
document.getElementById('clearDataBtn')?.addEventListener('click', () => {
    if(confirm("Are you sure you want to permanently delete your data?")) {
        alert("Delete request sent to backend via GDPR protocol.");
    }
});
