// Configuration
// 🔧 IMPORTANT: After deploying backend to Render, replace the URL below
// with your actual Render URL, e.g. 'https://your-app-name.onrender.com/api'
const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : 'https://campus-navigation-orsz.onrender.com/api';

// Global state
let currentLocation = null;
let currentLocationName = null;
let destinationLocation = null;
let calculatedPath = [];
let currentStepIndex = 0;
let html5QrCode = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('navigate.html')) {
        initializeNavigation();
    }
});

// Initialize navigation page
async function initializeNavigation() {
    await loadLocations();
    initQRScanner();
}

// Load all locations from backend
async function loadLocations() {
    try {
        const response = await fetch(`${API_URL}/locations`);
        const locations = await response.json();
        
        const select = document.getElementById('destination-select');
        locations.forEach(location => {
            const option = document.createElement('option');
            option.value = location.id;
            option.textContent = location.name;
            select.appendChild(option);
        });

        console.log('✅ Loaded', locations.length, 'locations');
    } catch (error) {
        console.error('❌ Error loading locations:', error);
        alert('Failed to load locations. Make sure backend is running on http://localhost:3000');
    }
}

// Initialize QR Scanner
function initQRScanner() {
    const qrReader = document.getElementById('qr-reader');
    
    if (!qrReader) return;
    
    // Stop existing scanner if any
    if (html5QrCode) {
        html5QrCode.stop().catch(err => console.log(err));
    }
    
    html5QrCode = new Html5Qrcode("qr-reader");
    
    const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 }
    };
    
    html5QrCode.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
            console.log(`QR Code detected: ${decodedText}`);
            
            // Stop scanner
            html5QrCode.stop().then(() => {
                onQRScanSuccess(decodedText);
            }).catch(err => console.log(err));
        },
        (errorMessage) => {
            // Scanning errors - can be ignored
        }
    ).catch(err => {
        console.error('❌ Error starting QR scanner:', err);
        alert('Unable to access camera. Please allow camera permissions.');
    });
}

// Handle QR code scan result
function onQRScanSuccess(locationId) {
    currentLocation = locationId;
    
    // Get location name from dropdown
    const select = document.getElementById('destination-select');
    const option = Array.from(select.options).find(opt => opt.value === locationId);
    currentLocationName = option ? option.textContent : locationId;
    
    // Display current location
    document.getElementById('current-location-name').textContent = currentLocationName;
    document.getElementById('current-location-display').style.display = 'block';
    
    console.log('✅ Current location set to:', currentLocationName);
    
    // Move to destination selection
    setTimeout(() => {
        showStep('step-select-destination');
        document.getElementById('from-location').textContent = currentLocationName;
    }, 1500);
}

// Calculate path using A*
async function calculatePath() {
    destinationLocation = document.getElementById('destination-select').value;
    
    if (!destinationLocation) {
        alert('Please select a destination');
        return;
    }
    
    if (currentLocation === destinationLocation) {
        alert('You are already at your destination!');
        return;
    }
    
    // Show loading
    document.getElementById('loading-overlay').style.display = 'flex';
    
    try {
        console.log('🔍 Calculating path from', currentLocation, 'to', destinationLocation);
        
        const response = await fetch(`${API_URL}/calculate-path`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: currentLocation,
                to: destinationLocation
            })
        });
        
        const data = await response.json();
        
        if (data.path && data.path.length > 0) {
            calculatedPath = data.path;
            currentStepIndex = 0;
            
            console.log('✅ Path calculated:', calculatedPath.length, 'steps');
            console.log('Total distance:', data.distance, 'meters');
            
            // Hide loading
            document.getElementById('loading-overlay').style.display = 'none';
            
            // Start navigation
            startNavigation();
        } else {
            throw new Error('No path found');
        }
        
    } catch (error) {
        console.error('❌ Error calculating path:', error);
        document.getElementById('loading-overlay').style.display = 'none';
        alert('Failed to calculate path. Please try again.');
    }
}

// Start navigation
function startNavigation() {
    showStep('step-navigation');
    updateNavigationUI();
    drawArrow();
}

// Update navigation UI
function updateNavigationUI() {
    if (currentStepIndex >= calculatedPath.length - 1) {
        showDestinationReached();
        return;
    }
    
    const currentNode = calculatedPath[currentStepIndex];
    const nextNode = calculatedPath[currentStepIndex + 1];
    
    // Calculate direction
    const direction = getDirection(currentNode, nextNode);
    
    // Update UI
    document.getElementById('direction-icon').textContent = direction.icon;
    document.getElementById('direction-instruction').textContent = direction.text;
    document.getElementById('direction-distance').textContent = 
        `Distance: ${direction.distance.toFixed(1)}m`;
    
    // Update progress
    const progress = ((currentStepIndex + 1) / calculatedPath.length) * 100;
    document.getElementById('progress-fill').style.width = `${progress}%`;
    document.getElementById('progress-text').textContent = 
        `Step ${currentStepIndex + 1} of ${calculatedPath.length}`;
    
    // Show upcoming steps
    displayUpcomingSteps();
    
    // Update arrow
    drawArrow();
}

// Get direction between two nodes
function getDirection(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    
    let icon, text;
    
    if (angle >= -45 && angle < 45) {
        icon = '➡️';
        text = `Turn right towards ${to.name}`;
    } else if (angle >= 45 && angle < 135) {
        icon = '⬆️';
        text = `Go straight to ${to.name}`;
    } else if (angle >= 135 || angle < -135) {
        icon = '⬅️';
        text = `Turn left towards ${to.name}`;
    } else {
        icon = '⬇️';
        text = `Go back to ${to.name}`;
    }
    
    return { icon, text, distance, angle };
}

// Display upcoming steps
function displayUpcomingSteps() {
    const upcomingList = document.getElementById('upcoming-steps');
    upcomingList.innerHTML = '';
    
    for (let i = currentStepIndex + 2; i < Math.min(currentStepIndex + 5, calculatedPath.length); i++) {
        const li = document.createElement('li');
        li.textContent = calculatedPath[i].name;
        upcomingList.appendChild(li);
    }
}

// Draw arrow on canvas
function drawArrow() {
    const canvas = document.getElementById('arrow-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    
    if (currentStepIndex >= calculatedPath.length - 1) return;
    
    const currentNode = calculatedPath[currentStepIndex];
    const nextNode = calculatedPath[currentStepIndex + 1];
    const direction = getDirection(currentNode, nextNode);
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const length = 100;
    
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((direction.angle + 90) * Math.PI / 180);
    
    // Draw arrow
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.lineTo(-30, -length + 50);
    ctx.lineTo(-10, -length + 50);
    ctx.lineTo(-10, length);
    ctx.lineTo(10, length);
    ctx.lineTo(10, -length + 50);
    ctx.lineTo(30, -length + 50);
    ctx.closePath();
    
    const gradient = ctx.createLinearGradient(0, -length, 0, length);
    gradient.addColorStop(0, '#667eea');
    gradient.addColorStop(1, '#764ba2');
    
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    ctx.restore();
}

// Show destination reached
function showDestinationReached() {
    document.getElementById('direction-icon').textContent = '🎯';
    document.getElementById('direction-instruction').textContent = 'You have reached your destination!';
    document.getElementById('direction-distance').textContent = '';
    document.getElementById('progress-fill').style.width = '100%';
    
    // Clear canvas
    const canvas = document.getElementById('arrow-canvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    setTimeout(() => {
        if (confirm('Navigation complete! Start a new navigation?')) {
            location.reload();
        }
    }, 2000);
}

// Move to next step
function nextStep() {
    if (currentStepIndex < calculatedPath.length - 1) {
        currentStepIndex++;
        updateNavigationUI();
        console.log('Moving to step', currentStepIndex + 1);
    }
}

// Stop navigation
function stopNavigation() {
    if (confirm('Are you sure you want to stop navigation?')) {
        location.reload();
    }
}

// Navigation functions
function showStep(stepId) {
    document.querySelectorAll('.step-container').forEach(step => {
        step.classList.remove('active');
    });
    document.getElementById(stepId).classList.add('active');
}

function backToScan() {
    showStep('step-scan-location');
    initQRScanner();
}

function goHome() {
    window.location.href = 'index.html';
}

// Stop scanner when leaving page
window.addEventListener('beforeunload', () => {
    if (html5QrCode) {
        html5QrCode.stop().catch(err => console.log(err));
    }
});