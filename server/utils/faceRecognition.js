class FaceRecognitionService {
  compareEmbeddings(embedding1, embedding2, threshold = 0.85) {
    if (!Array.isArray(embedding1) || !Array.isArray(embedding2)) {
      throw new Error('Embeddings must be arrays');
    }

    if (embedding1.length !== embedding2.length) {
      throw new Error('Embedding lengths must match');
    }

    // Use Euclidean distance - standard for face-api.js
    let sumSquaredDiff = 0;
    for (let i = 0; i < embedding1.length; i++) {
      const diff = embedding1[i] - embedding2[i];
      sumSquaredDiff += diff * diff;
    }
    const euclideanDistance = Math.sqrt(sumSquaredDiff);
    
    // face-api.js uses distance threshold of 0.6 (lower = more similar)
    // Convert to similarity score (1 = identical, 0 = completely different)
    // Typical face distances: same person < 0.4, different person > 0.6
    const similarity = Math.max(0, 1 - (euclideanDistance / 1.0));
    
    // Strict matching: distance must be < 0.5 for same person
    const isMatch = euclideanDistance < 0.5;
    
    console.log(`Face comparison: distance=${euclideanDistance.toFixed(4)}, similarity=${similarity.toFixed(4)}, isMatch=${isMatch}`);
    
    return {
      similarity,
      distance: euclideanDistance,
      isMatch
    };
  }

  calculateEuclideanDistance(vector1, vector2) {
    let sum = 0;
    for (let i = 0; i < vector1.length; i++) {
      const diff = vector1[i] - vector2[i];
      sum += diff * diff;
    }
    return Math.sqrt(sum);
  }

  calculateAverageEmbedding(embeddings) {
    if (!Array.isArray(embeddings) || embeddings.length === 0) {
      throw new Error('No embeddings provided');
    }
    const length = embeddings[0].length;
    const average = new Array(length).fill(0);
    embeddings.forEach(embedding => {
      embedding.forEach((value, idx) => {
        average[idx] += value;
      });
    });
    return average.map(value => value / embeddings.length);
  }
}

module.exports = new FaceRecognitionService();
