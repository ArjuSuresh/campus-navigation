const QRCode = require('qrcode');
const fs = require('fs');

const locations = [
    'N1', 'N2', 'N3', 'N4', 'N5',
    'TE_LAB', 'MT_LAB', 'MECH_FR',
    'LEC_A', 'LEC_B', 'FAC_CENTER',
    'LEC_C', 'LEC_D', 'FAC_ROOM',
    'STAIRS_L', 'STAIRS_R', 'STAIRS_M',
    'MECH_HOD', 'AI_HOD'
];

// Create qr-codes directory if it doesn't exist
if (!fs.existsSync('qr-codes')) {
    fs.mkdirSync('qr-codes');
}

console.log('🎯 Generating QR codes...\n');

locations.forEach(loc => {
    QRCode.toFile(`qr-codes/${loc}.png`, loc, {
        width: 300,
        margin: 2,
        color: {
            dark: '#000000',
            light: '#FFFFFF'
        }
    }, (err) => {
        if (err) {
            console.error(`❌ Error generating ${loc}:`, err);
        } else {
            console.log(`✅ Generated: ${loc}.png`);
        }
    });
});

console.log('\n🎉 All QR codes will be saved in qr-codes/ folder');