const fs = require('fs');
const path = require('path');
const https = require('https');

const MODELS_DIR = path.join(__dirname, '../client/public/models');
const BASE_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';

const MODELS = [
  'tiny_face_detector_model-weights_manifest.json',
  'tiny_face_detector_model-shard1',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1',
  'face_expression_model-weights_manifest.json',
  'face_expression_model-shard1'
];

// Create models directory if it doesn't exist
if (!fs.existsSync(MODELS_DIR)) {
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  console.log('📁 Created models directory');
}

// Download function
function downloadFile(url, filename) {
  return new Promise((resolve, reject) => {
    const filePath = path.join(MODELS_DIR, filename);
    
    // Skip if file already exists
    if (fs.existsSync(filePath)) {
      console.log(`✅ ${filename} already exists`);
      resolve();
      return;
    }

    console.log(`📥 Downloading ${filename}...`);
    
    const file = fs.createWriteStream(filePath);
    
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download ${filename}: ${response.statusCode}`));
        return;
      }
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        console.log(`✅ Downloaded ${filename}`);
        resolve();
      });
      
      file.on('error', (err) => {
        fs.unlink(filePath, () => {}); // Delete the file on error
        reject(err);
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

// Main download function
async function downloadModels() {
  console.log('🚀 Starting face-api.js models download...\n');
  
  try {
    for (const model of MODELS) {
      const url = `${BASE_URL}/${model}`;
      await downloadFile(url, model);
    }
    
    console.log('\n🎉 All models downloaded successfully!');
    console.log('📍 Models location:', MODELS_DIR);
    console.log('\n✨ Your face recognition system is ready to use!');
    
  } catch (error) {
    console.error('\n❌ Error downloading models:', error.message);
    console.log('\n📝 Manual download instructions:');
    console.log('1. Create directory: client/public/models/');
    console.log('2. Download models from: https://github.com/justadudewhohacks/face-api.js/tree/master/weights');
    console.log('3. Place all model files in the models directory');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  downloadModels();
}

module.exports = { downloadModels };
